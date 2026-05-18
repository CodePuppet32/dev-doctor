export const sensitivityClasses = [
  "public_metadata",
  "repo_metadata",
  "local_machine_metadata",
  "developer_identifier",
  "sensitive_key_name",
  "secret_value",
  "raw_output",
  "blocked",
] as const;

export type SensitivityClass = (typeof sensitivityClasses)[number];

const defaultBlocked: ReadonlySet<SensitivityClass> = new Set([
  "secret_value",
  "raw_output",
  "blocked",
]);

export function isUploadableSensitivity(
  sensitivity: SensitivityClass,
  options: { allowSensitiveKeyNames?: boolean; allowRawOutput?: boolean } = {},
): boolean {
  if (sensitivity === "sensitive_key_name") {
    return options.allowSensitiveKeyNames === true;
  }

  if (sensitivity === "raw_output") {
    return options.allowRawOutput === true;
  }

  return !defaultBlocked.has(sensitivity);
}
