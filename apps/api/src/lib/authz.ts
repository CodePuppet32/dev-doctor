import type { FastifyReply, FastifyRequest } from "fastify";
import { toErrorResponse } from "./errors.js";

export const roles = [
  "owner",
  "admin",
  "maintainer",
  "developer",
  "viewer",
] as const;

export type Role = (typeof roles)[number];

export const projectTokenScopes = [
  "check_run:write",
  "project:read",
  "project:health:read",
  "config:validate",
  "token:metadata:read",
] as const;

export type ProjectTokenScope = (typeof projectTokenScopes)[number];

export type ActorType =
  | "anonymous"
  | "development"
  | "user"
  | "project_token"
  | "service";

export interface AuthMembership {
  org_id: string;
  role: Role;
}

export interface AuthContext {
  actor_type: ActorType;
  actor_id: string;
  org_id?: string;
  project_id?: string;
  role?: Role;
  scopes: string[];
  request_id: string;
  auth_method:
    | "none"
    | "development"
    | "cli_session"
    | "project_token"
    | "service";
  memberships: AuthMembership[];
  token_id?: string;
  token_prefix?: string;
}

const roleOrder: Record<Role, number> = {
  owner: 5,
  admin: 4,
  maintainer: 3,
  developer: 2,
  viewer: 1,
};

const rolePermissions: Record<Role, string[]> = {
  owner: [
    "org:manage",
    "members:manage",
    "project_tokens:manage",
    "dashboard:read",
    "check_run:write",
    "projects:manage",
    "project_settings:manage",
  ],
  admin: [
    "projects:manage",
    "project_tokens:manage",
    "dashboard:read",
    "check_run:write",
  ],
  maintainer: [
    "project_settings:manage",
    "project_tokens:manage",
    "dashboard:read",
    "check_run:write",
  ],
  developer: ["dashboard:read", "check_run:write"],
  viewer: ["dashboard:read"],
};

export function anonymousAuthContext(requestId: string): AuthContext {
  return {
    actor_type: "anonymous",
    actor_id: "anonymous",
    scopes: [],
    request_id: requestId,
    auth_method: "none",
    memberships: [],
  };
}

export function developmentAuthContext(requestId: string): AuthContext {
  return {
    actor_type: "development",
    actor_id: "dev-user",
    role: "owner",
    scopes: ["*"],
    request_id: requestId,
    auth_method: "development",
    memberships: [{ org_id: "*", role: "owner" }],
  };
}

export function isDevelopmentActor(context: AuthContext): boolean {
  return context.actor_type === "development";
}

export function isAuthenticated(context: AuthContext): boolean {
  return context.actor_type !== "anonymous";
}

export function hasScope(context: AuthContext, scope: string): boolean {
  return context.scopes.includes("*") || context.scopes.includes(scope);
}

export function roleForOrg(
  context: AuthContext,
  orgId: string,
): Role | undefined {
  if (isDevelopmentActor(context)) {
    return "owner";
  }
  return context.memberships.find((membership) => membership.org_id === orgId)
    ?.role;
}

export function hasRoleAtLeast(
  context: AuthContext,
  orgId: string,
  minimumRole: Role,
): boolean {
  const role = roleForOrg(context, orgId);
  return role ? roleOrder[role] >= roleOrder[minimumRole] : false;
}

export function hasRolePermission(
  context: AuthContext,
  orgId: string,
  permission: string,
): boolean {
  const role = roleForOrg(context, orgId);
  return role ? rolePermissions[role].includes(permission) : false;
}

export function canReadOrg(context: AuthContext, orgId: string): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  if (context.actor_type === "user") {
    return Boolean(roleForOrg(context, orgId));
  }
  return false;
}

export function canManageMembers(context: AuthContext, orgId: string): boolean {
  return hasRolePermission(context, orgId, "members:manage");
}

export function canReadAuditLogs(context: AuthContext, orgId: string): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  return hasRoleAtLeast(context, orgId, "admin");
}

export function canSendSlackDigest(
  context: AuthContext,
  orgId: string,
): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  return hasRoleAtLeast(context, orgId, "admin");
}

export function canManageProjects(
  context: AuthContext,
  orgId: string,
): boolean {
  return hasRolePermission(context, orgId, "projects:manage");
}

export function canReadProject(
  context: AuthContext,
  orgId: string,
  projectId: string,
): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  if (context.actor_type === "project_token") {
    return (
      context.org_id === orgId &&
      context.project_id === projectId &&
      (hasScope(context, "project:read") ||
        hasScope(context, "project:health:read"))
    );
  }
  return hasRolePermission(context, orgId, "dashboard:read");
}

export function canUploadCheckRun(
  context: AuthContext,
  orgId: string,
  projectId: string,
): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  if (context.actor_type === "project_token") {
    return (
      context.org_id === orgId &&
      context.project_id === projectId &&
      hasScope(context, "check_run:write")
    );
  }
  return hasRolePermission(context, orgId, "check_run:write");
}

export function canManageProjectTokens(
  context: AuthContext,
  orgId: string,
  projectId: string,
): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  if (context.actor_type !== "user") {
    return false;
  }
  return (
    canReadProject(context, orgId, projectId) &&
    hasRolePermission(context, orgId, "project_tokens:manage")
  );
}

export function canValidateConfig(
  context: AuthContext,
  orgId: string,
  projectId: string,
): boolean {
  if (isDevelopmentActor(context)) {
    return true;
  }
  if (context.actor_type === "project_token") {
    return (
      context.org_id === orgId &&
      context.project_id === projectId &&
      hasScope(context, "config:validate")
    );
  }
  return canReadProject(context, orgId, projectId);
}

export function sendAuthError(
  request: FastifyRequest,
  reply: FastifyReply,
  status: 401 | 403,
  code: "UNAUTHORIZED" | "FORBIDDEN",
  message = status === 401
    ? "Authentication is required."
    : "You do not have access to this resource.",
): void {
  void reply.status(status).send(
    toErrorResponse({
      code,
      message,
      requestId: request.id,
    }),
  );
}

export function requireAuthenticated(
  request: FastifyRequest,
  reply: FastifyReply,
): boolean {
  if (isAuthenticated(request.authContext)) {
    return true;
  }
  sendAuthError(request, reply, 401, "UNAUTHORIZED");
  return false;
}
