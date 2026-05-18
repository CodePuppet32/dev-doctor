export const providerTypes = [
  "language_runtime",
  "package_manager",
  "tool_version",
  "service_runtime",
  "database",
  "environment",
  "repo",
  "ci",
  "migration",
  "test",
] as const;

export type ProviderType = (typeof providerTypes)[number];

export const rulePackSources = [
  "builtin",
  "org_policy",
  "third_party",
] as const;

export type RulePackSource = (typeof rulePackSources)[number];

export interface RulePackMetadata {
  id: string;
  version: string;
  publisher: string;
  source: RulePackSource;
  signatureRequired: boolean;
}

export interface OrgProviderPolicy {
  disabledProviders: string[];
  disabledChecks: string[];
  disabledFixers: string[];
  allowedCapabilities: string[];
}
