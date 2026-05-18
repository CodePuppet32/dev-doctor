import type { SensitivityClass } from "./sensitivity.js";
import type { ProviderType, RulePackMetadata } from "./providers.js";

export const checkStatuses = [
  "pass",
  "fail",
  "skip",
  "error",
  "not_applicable",
] as const;

export const severities = ["info", "warning", "error", "critical"] as const;

export type CheckStatus = (typeof checkStatuses)[number];
export type Severity = (typeof severities)[number];

export interface EvidenceField {
  key: string;
  value: string | number | boolean | null;
  sensitivity: SensitivityClass;
  uploadableByDefault: boolean;
}

export interface CheckResult {
  checkId: string;
  providerId?: string;
  providerType?: ProviderType;
  rulePackId?: string;
  capabilities?: string[];
  category?: string;
  status: CheckStatus;
  severity: Severity;
  message: string;
  durationMs?: number;
  fixAvailable?: boolean;
  fixRisk?: string;
  evidence: EvidenceField[];
}

export interface CheckRunPayload {
  runId: string;
  source: "cli" | "ci";
  runType?: "check" | "setup" | "ci_validate";
  orgId?: string;
  projectId?: string;
  projectSlug: string;
  configVersion: number;
  profileName?: string;
  redactedProjectRoot?: string;
  providers?: Array<{
    id: string;
    type: ProviderType;
    version: string;
  }>;
  rulePacks?: RulePackMetadata[];
  capabilities?: string[];
  ecosystem?: Record<string, unknown>;
  summary?: Record<string, number>;
  cliVersion?: string;
  os?: string;
  arch?: string;
  commitSha?: string;
  branch?: string;
  durationMs?: number;
  startedAt: string;
  completedAt: string;
  results: CheckResult[];
}
