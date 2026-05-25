import { ZodError } from "zod";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "CONFLICT"
  | "UPLOAD_REJECTED"
  | "INTERNAL_SERVER_ERROR"
  | "SERVICE_UNAVAILABLE";

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}

export interface SafeErrorResponse {
  statusCode: number;
  body: ApiErrorShape;
}

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function toErrorResponse(input: {
  code: string;
  message: string;
  requestId: string;
}): ApiErrorShape {
  return {
    error: {
      code: input.code,
      message: input.message,
      requestId: input.requestId,
    },
  };
}

export function toSafeErrorResponse(
  error: unknown,
  requestId: string,
  nodeEnv = process.env.NODE_ENV,
): SafeErrorResponse {
  const productionLike =
    nodeEnv === "production" || process.env.DEVDOCTOR_HOSTED_BETA === "true";
  const mapped = mapError(error);
  const rawMessage = error instanceof Error ? error.message : String(error);
  const message = productionLike
    ? mapped.safeMessage
    : redactErrorMessage(rawMessage || mapped.safeMessage);
  return {
    statusCode: mapped.statusCode,
    body: toErrorResponse({
      code: mapped.code,
      message,
      requestId,
    }),
  };
}

function mapError(error: unknown): {
  statusCode: number;
  code: ApiErrorCode;
  safeMessage: string;
} {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      safeMessage: error.message,
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      code: "VALIDATION_ERROR",
      safeMessage: "Request validation failed.",
    };
  }

  const statusCode = statusCodeFromError(error);
  if (statusCode === 400) {
    return {
      statusCode,
      code: "VALIDATION_ERROR",
      safeMessage: "Request validation failed.",
    };
  }
  if (statusCode === 401) {
    return {
      statusCode,
      code: "UNAUTHORIZED",
      safeMessage: "Authentication is required.",
    };
  }
  if (statusCode === 403) {
    return {
      statusCode,
      code: "FORBIDDEN",
      safeMessage: "You do not have access to this resource.",
    };
  }
  if (statusCode === 404) {
    return {
      statusCode,
      code: "NOT_FOUND",
      safeMessage: "The requested resource was not found.",
    };
  }
  if (statusCode === 409) {
    return {
      statusCode,
      code: "CONFLICT",
      safeMessage: "The request conflicts with the current resource state.",
    };
  }
  if (statusCode === 413) {
    return {
      statusCode,
      code: "UPLOAD_REJECTED",
      safeMessage: "The upload was rejected.",
    };
  }
  if (statusCode === 429) {
    return {
      statusCode,
      code: "RATE_LIMITED",
      safeMessage: "Too many requests. Try again shortly.",
    };
  }
  if (statusCode === 503) {
    return {
      statusCode,
      code: "SERVICE_UNAVAILABLE",
      safeMessage: "Service is temporarily unavailable.",
    };
  }

  return {
    statusCode: 500,
    code: "INTERNAL_SERVER_ERROR",
    safeMessage: "Internal server error.",
  };
}

function statusCodeFromError(error: unknown): number {
  if (!error || typeof error !== "object") {
    return 500;
  }
  const candidate = Number((error as { statusCode?: unknown }).statusCode);
  if (Number.isInteger(candidate) && candidate >= 400 && candidate < 600) {
    return candidate;
  }
  return 500;
}

export function redactErrorMessage(value: string): string {
  return value
    .replace(
      /\b(?:postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?|amqp|kafka):\/\/[^\s'"<>]+/gi,
      "[redacted-dsn]",
    )
    .replace(/\bBearer\s+[-A-Za-z0-9_./:+]+/gi, "Bearer [redacted]")
    .replace(/\bdd[cp]_[A-Za-z0-9_./:+-]+/g, "[redacted-token]")
    .replace(
      /\b(?:ghp|gho|ghu|ghs|glpat|sk|xox[baprs])-[-A-Za-z0-9_]{8,}\b/g,
      "[redacted-token]",
    )
    .replace(
      /\b([A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|PASSWD|DATABASE_URL|REDIS_URL|DSN|API_KEY)[A-Z0-9_]*)=([^\s,;]+)/gi,
      "$1=[redacted]",
    )
    .replace(/PrismaClient\w+/g, "database client")
    .slice(0, 240);
}
