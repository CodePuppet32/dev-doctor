export const fixerRisks = [
  "read_only",
  "local_write_non_destructive",
  "repo_command_requires_consent",
  "network_or_install_requires_consent",
  "service_start_requires_consent",
  "global_machine_change_requires_consent",
  "destructive_requires_typed_confirmation",
  "manual_only",
  "unsupported",
] as const;

export type FixerRisk = (typeof fixerRisks)[number];
