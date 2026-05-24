import type { FastifyInstance } from "fastify";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  canReadOrg,
  isAuthenticated,
  requireAuthenticated,
  type Role,
} from "../../lib/authz.js";
import type { CheckRunStore } from "../../lib/store.js";
import { toErrorResponse } from "../../lib/errors.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";
import {
  generateCliToken,
  generateDeviceCode,
  generateUserCode,
  hashToken,
  normalizeUserCode,
  tokenPrefix,
} from "../../lib/token-security.js";

const startResponseExpiresInSeconds = 15 * 60;
const devicePollIntervalSeconds = 2;
const cliSessionExpiresInSeconds = 30 * 24 * 60 * 60;

const devicePollSchema = z.object({
  device_code: z.string().min(1),
});

const deviceApproveSchema = z.object({
  user_code: z.string().min(1),
  orgId: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

const betaLoginSchema = z.object({
  email: z.string().email(),
  inviteCode: z.string().min(1),
  orgId: z.string().min(1).optional(),
  displayName: z.string().min(1).optional(),
});

export async function registerAuthRoutes(
  app: FastifyInstance,
  store: CheckRunStore,
): Promise<void> {
  app.post("/v1/auth/device/start", async (request, reply) => {
    if (
      !(await enforceRateLimit(request, reply, {
        bucket: "auth-device-start",
        limit: 20,
        windowMs: 60_000,
      }))
    ) {
      return;
    }
    const deviceCode = generateDeviceCode();
    const userCode = generateUserCode();
    const expiresAt = new Date(
      Date.now() + startResponseExpiresInSeconds * 1000,
    ).toISOString();
    await store.createCliDeviceCode({
      deviceCodeHash: hashToken(deviceCode),
      userCodeHash: hashToken(normalizeUserCode(userCode)),
      userCodePrefix: userCode.slice(0, 4),
      expiresAt,
      intervalSeconds: devicePollIntervalSeconds,
    });
    if (process.env.DEVDOCTOR_AUDIT_DEVICE_START_ORG_ID) {
      await store.createAuditLog({
        orgId: process.env.DEVDOCTOR_AUDIT_DEVICE_START_ORG_ID,
        actorType: "anonymous",
        actorId: "anonymous",
        authMethod: "none",
        action: "device_code.created",
        targetType: "cli_device_code",
        metadata: { userCodePrefix: userCode.slice(0, 4) },
        requestId: request.id,
      });
    }
    const verificationUri = `${webUrl()}/auth/device`;
    return reply.status(201).send({
      device_code: deviceCode,
      user_code: userCode,
      verification_uri: verificationUri,
      verification_uri_complete: `${verificationUri}?user_code=${encodeURIComponent(
        userCode,
      )}`,
      expires_in: startResponseExpiresInSeconds,
      interval: devicePollIntervalSeconds,
    });
  });

  app.post("/v1/auth/device/poll", async (request, reply) => {
    const body = devicePollSchema.parse(request.body);
    if (
      !(await enforceRateLimit(request, reply, {
        bucket: "auth-device-poll",
        key: hashToken(body.device_code),
        limit: 60,
        windowMs: 60_000,
      }))
    ) {
      return;
    }
    const record = await store.findCliDeviceCodeByDeviceHash(
      hashToken(body.device_code),
    );
    if (!record) {
      return reply.status(400).send(
        toErrorResponse({
          code: "INVALID_DEVICE_CODE",
          message: "Device code is invalid.",
          requestId: request.id,
        }),
      );
    }
    if (Date.parse(record.expires_at) <= Date.now()) {
      return reply.status(400).send(
        toErrorResponse({
          code: "EXPIRED_DEVICE_CODE",
          message: "Device code has expired.",
          requestId: request.id,
        }),
      );
    }
    if (
      record.last_polled_at &&
      Date.now() - Date.parse(record.last_polled_at) <
        record.interval_seconds * 1000
    ) {
      return reply.status(429).send(
        toErrorResponse({
          code: "SLOW_DOWN",
          message: "Poll interval has not elapsed.",
          requestId: request.id,
        }),
      );
    }
    await store.markCliDeviceCodePolled(record.id);
    if (record.status === "pending") {
      return { status: "pending" };
    }
    if (record.status !== "approved" || !record.user_id) {
      return reply.status(400).send(
        toErrorResponse({
          code: "INVALID_DEVICE_CODE",
          message: "Device code is no longer valid.",
          requestId: request.id,
        }),
      );
    }
    const token = generateCliToken();
    const session = await store.createCliSession({
      userId: record.user_id,
      tokenHash: hashToken(token),
      prefix: tokenPrefix(token),
      scopes: ["dashboard:read", "check_run:write", "project:read"],
      expiresAt: new Date(
        Date.now() + cliSessionExpiresInSeconds * 1000,
      ).toISOString(),
    });
    await store.consumeCliDeviceCode(record.id);
    if (record.org_id) {
      await store.createAuditLog({
        orgId: record.org_id,
        actorUserId: record.user_id,
        actorType: "user",
        actorId: record.user_id,
        authMethod: "device_flow",
        action: "login",
        targetType: "cli_session",
        targetId: session.id,
        metadata: { tokenPrefix: session.prefix },
        requestId: request.id,
      });
      await store.createAuditLog({
        orgId: record.org_id,
        actorUserId: record.user_id,
        actorType: "user",
        actorId: record.user_id,
        authMethod: "device_flow",
        action: "cli_session.created",
        targetType: "cli_session",
        targetId: session.id,
        metadata: { tokenPrefix: session.prefix },
        requestId: request.id,
      });
    }
    return {
      status: "approved",
      access_token: token,
      token_type: "Bearer",
      expires_in: cliSessionExpiresInSeconds,
      scopes: session.scopes,
    };
  });

  app.post("/v1/auth/device/approve", async (request, reply) => {
    if (!requireAuthenticated(request, reply)) {
      return;
    }
    if (
      !(await enforceRateLimit(request, reply, {
        bucket: "auth-device-approve",
        key: request.authContext.actor_id,
        limit: 30,
        windowMs: 60_000,
      }))
    ) {
      return;
    }
    const body = deviceApproveSchema.parse(request.body);
    const record = await store.findCliDeviceCodeByUserHash(
      hashToken(normalizeUserCode(body.user_code)),
    );
    if (!record) {
      return reply.status(400).send(
        toErrorResponse({
          code: "INVALID_USER_CODE",
          message: "User code is invalid.",
          requestId: request.id,
        }),
      );
    }
    if (Date.parse(record.expires_at) <= Date.now()) {
      return reply.status(400).send(
        toErrorResponse({
          code: "EXPIRED_DEVICE_CODE",
          message: "Device code has expired.",
          requestId: request.id,
        }),
      );
    }
    const user = await approvingUser(request, store, body.email);
    if (!user) {
      return reply.status(403).send(
        toErrorResponse({
          code: "FORBIDDEN",
          message: "You do not have access to this resource.",
          requestId: request.id,
        }),
      );
    }
    if (body.orgId) {
      if (!canReadOrg(request.authContext, body.orgId)) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      if (request.authContext.actor_type === "development") {
        await store.upsertMembership({
          orgId: body.orgId,
          userId: user.id,
          role: "owner",
        });
      }
    }
    const approved = await store.approveCliDeviceCode({
      id: record.id,
      userId: user.id,
      orgId: body.orgId,
    });
    if (!approved) {
      return reply.status(400).send(
        toErrorResponse({
          code: "INVALID_DEVICE_CODE",
          message: "Device code is no longer pending.",
          requestId: request.id,
        }),
      );
    }
    if (body.orgId) {
      await store.createAuditLog({
        orgId: body.orgId,
        actorUserId: user.id,
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "device_code.approved",
        targetType: "cli_device_code",
        targetId: approved.id,
        metadata: { userCodePrefix: approved.user_code_prefix },
        requestId: request.id,
      });
    }
    return { status: "approved" };
  });

  app.post("/v1/auth/beta/login", async (request, reply) => {
    if (
      !(await enforceRateLimit(request, reply, {
        bucket: "auth-beta-login",
        limit: 20,
        windowMs: 60_000,
      }))
    ) {
      return;
    }
    const configuredInvite = process.env.DEVDOCTOR_BETA_INVITE_CODE;
    if (!configuredInvite) {
      return reply.status(404).send(
        toErrorResponse({
          code: "BETA_LOGIN_DISABLED",
          message: "Beta browser login is not enabled for this deployment.",
          requestId: request.id,
        }),
      );
    }
    const body = betaLoginSchema.parse(request.body);
    const configuredOrgId = betaInviteOrgId();
    if (!inviteCodesMatch(body.inviteCode, configuredInvite)) {
      if (
        !(await enforceRateLimit(request, reply, {
          bucket: "auth-beta-login-failure",
          key: `${request.ip}:${body.email.toLowerCase()}`,
          limit: 5,
          windowMs: 60_000,
        }))
      ) {
        return;
      }
      await auditBetaLoginFailure(store, {
        orgId: configuredOrgId,
        reason: "invalid_invite",
        email: body.email,
        requestId: request.id,
      });
      return reply.status(401).send(
        toErrorResponse({
          code: "UNAUTHORIZED",
          message: "Authentication is required.",
          requestId: request.id,
        }),
      );
    }
    const role = betaInviteRole();
    if (!configuredOrgId) {
      await auditBetaLoginFailure(store, {
        orgId: configuredOrgId,
        reason: "missing_invite_org",
        email: body.email,
        requestId: request.id,
      });
      return reply.status(400).send(
        toErrorResponse({
          code: "BETA_ORG_REQUIRED",
          message:
            "DEVDOCTOR_BETA_INVITE_ORG_ID must name the seeded beta organization.",
          requestId: request.id,
        }),
      );
    }
    if (role.error) {
      await auditBetaLoginFailure(store, {
        orgId: configuredOrgId,
        reason: role.reason,
        email: body.email,
        requestId: request.id,
      });
      return reply.status(400).send(
        toErrorResponse({
          code: role.code,
          message: role.message,
          requestId: request.id,
        }),
      );
    }
    if (body.orgId && body.orgId !== configuredOrgId) {
      await auditBetaLoginFailure(store, {
        orgId: configuredOrgId,
        reason: "org_mismatch",
        email: body.email,
        requestId: request.id,
      });
      return reply.status(403).send(
        toErrorResponse({
          code: "FORBIDDEN",
          message: "The invite code is not valid for that organization.",
          requestId: request.id,
        }),
      );
    }
    const orgId = configuredOrgId;
    if (!orgId || !(await store.getOrganization(orgId))) {
      await auditBetaLoginFailure(store, {
        orgId,
        reason: "missing_seed_org",
        email: body.email,
        requestId: request.id,
      });
      return reply.status(400).send(
        toErrorResponse({
          code: "BETA_ORG_REQUIRED",
          message: "A seeded beta organization is required before login.",
          requestId: request.id,
        }),
      );
    }
    const user = await store.upsertUserByEmail({
      email: body.email,
      displayName: body.displayName,
    });
    const membership = await store.upsertMembership({
      orgId,
      userId: user.id,
      role: role.role,
    });
    const token = generateCliToken();
    const session = await store.createCliSession({
      userId: user.id,
      tokenHash: hashToken(token),
      prefix: tokenPrefix(token),
      scopes: ["dashboard:read", "check_run:write", "project:read"],
      expiresAt: new Date(
        Date.now() + cliSessionExpiresInSeconds * 1000,
      ).toISOString(),
    });
    await store.createAuditLog({
      orgId,
      actorUserId: user.id,
      actorType: "user",
      actorId: user.id,
      authMethod: "cli_session",
      action: "beta_login.succeeded",
      targetType: "browser_session",
      targetId: session.id,
      metadata: { tokenPrefix: session.prefix, role: role.role },
      requestId: request.id,
    });
    await store.createAuditLog({
      orgId,
      actorUserId: user.id,
      actorType: "user",
      actorId: user.id,
      authMethod: "cli_session",
      action: "browser_session.created",
      targetType: "browser_session",
      targetId: session.id,
      metadata: { tokenPrefix: session.prefix, role: role.role },
      requestId: request.id,
    });
    if (membership) {
      await store.createAuditLog({
        orgId,
        actorUserId: user.id,
        actorType: "user",
        actorId: user.id,
        authMethod: "cli_session",
        action: "membership.upserted",
        targetType: "membership",
        targetId: membership.id,
        metadata: { role: role.role, source: "beta_invite" },
        requestId: request.id,
      });
    }
    await store.createAuditLog({
      orgId,
      actorUserId: user.id,
      actorType: "user",
      actorId: user.id,
      authMethod: "cli_session",
      action: "login",
      targetType: "browser_session",
      targetId: session.id,
      metadata: { tokenPrefix: session.prefix, role: role.role },
      requestId: request.id,
    });
    return {
      access_token: token,
      token_type: "Bearer",
      expires_in: cliSessionExpiresInSeconds,
      user: { id: user.id, email: user.email, displayName: user.display_name },
      memberships: [{ org_id: orgId, role: role.role }],
    };
  });

  app.post("/v1/auth/logout", async (request, reply) => {
    if (!requireAuthenticated(request, reply)) {
      return;
    }
    if (
      request.authContext.auth_method === "cli_session" &&
      request.authContext.token_id
    ) {
      await store.revokeCliSession(request.authContext.token_id);
      for (const membership of request.authContext.memberships) {
        await store.createAuditLog({
          orgId: membership.org_id,
          actorUserId: request.authContext.actor_id,
          actorType: "user",
          actorId: request.authContext.actor_id,
          authMethod: "cli_session",
          action: "logout",
          targetType: "cli_session",
          targetId: request.authContext.token_id,
          metadata: {},
          requestId: request.id,
        });
      }
    }
    return { ok: true };
  });

  app.get("/v1/auth/whoami", async (request, reply) => {
    if (!isAuthenticated(request.authContext)) {
      return reply.status(401).send(
        toErrorResponse({
          code: "UNAUTHORIZED",
          message: "Authentication is required.",
          requestId: request.id,
        }),
      );
    }
    const user =
      request.authContext.actor_type === "user"
        ? await store.getUser(request.authContext.actor_id)
        : null;
    return {
      actor: {
        actor_type: request.authContext.actor_type,
        actor_id: request.authContext.actor_id,
        org_id: request.authContext.org_id,
        project_id: request.authContext.project_id,
        role: request.authContext.role,
        scopes: request.authContext.scopes,
        auth_method: request.authContext.auth_method,
        memberships: request.authContext.memberships,
        token_prefix: request.authContext.token_prefix,
      },
      user: user
        ? {
            id: user.id,
            email: user.email,
            displayName: user.display_name,
          }
        : null,
    };
  });
}

function webUrl(): string {
  return (process.env.DEVDOCTOR_WEB_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

async function approvingUser(
  request: { authContext: { actor_type: string; actor_id: string } },
  store: CheckRunStore,
  email?: string,
) {
  if (request.authContext.actor_type === "user") {
    return store.getUser(request.authContext.actor_id);
  }
  if (request.authContext.actor_type === "development") {
    return store.upsertUserByEmail({
      email:
        email ?? process.env.DEVDOCTOR_DEV_USER_EMAIL ?? "dev@local.devdoctor",
      displayName: "DevDoctor Local Beta User",
    });
  }
  return null;
}

function betaInviteOrgId(): string | undefined {
  return process.env.DEVDOCTOR_BETA_INVITE_ORG_ID;
}

function betaInviteRole():
  | { role: Role; error?: false }
  | {
      error: true;
      code: string;
      message: string;
      reason: string;
    } {
  const role = process.env.DEVDOCTOR_BETA_INVITE_ROLE;
  if (!role) {
    return {
      error: true,
      code: "BETA_INVITE_ROLE_REQUIRED",
      message: "DEVDOCTOR_BETA_INVITE_ROLE must be configured.",
      reason: "missing_invite_role",
    };
  }
  if (!["owner", "admin", "maintainer", "developer", "viewer"].includes(role)) {
    return {
      error: true,
      code: "BETA_INVITE_ROLE_INVALID",
      message: "DEVDOCTOR_BETA_INVITE_ROLE is invalid.",
      reason: "invalid_invite_role",
    };
  }
  if (
    (role === "owner" || role === "admin" || role === "maintainer") &&
    process.env.DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE !== "1"
  ) {
    return {
      error: true,
      code: "BETA_INVITE_ROLE_TOO_HIGH",
      message:
        "Elevated beta invite roles require DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE=1.",
      reason: "elevated_invite_role_blocked",
    };
  }
  return { role: role as Role };
}

function inviteCodesMatch(received: string, expected: string): boolean {
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

async function auditBetaLoginFailure(
  store: CheckRunStore,
  input: {
    orgId?: string;
    reason: string;
    email?: string;
    requestId?: string;
  },
): Promise<void> {
  if (!input.orgId) {
    return;
  }
  await store.createAuditLog({
    orgId: input.orgId,
    actorType: "anonymous",
    actorId: "anonymous",
    authMethod: "none",
    action: "beta_login.failed",
    targetType: "browser_session",
    metadata: {
      reason: input.reason,
      emailDomain: input.email?.split("@")[1]?.toLowerCase(),
    },
    requestId: input.requestId,
  });
}
