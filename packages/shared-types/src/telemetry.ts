import type { EvidenceField } from "./check-results.js";
import { isUploadableSensitivity } from "./sensitivity.js";

export interface TelemetryPolicy {
  uploadMachineName: boolean;
  uploadUsername: boolean;
  uploadEnvKeyNames: boolean;
  uploadRawOutput: boolean;
}

export function filterUploadableEvidence(
  evidence: EvidenceField[],
  policy: TelemetryPolicy,
): EvidenceField[] {
  return evidence.filter((field) =>
    isUploadableSensitivity(field.sensitivity, {
      allowSensitiveKeyNames: policy.uploadEnvKeyNames,
      allowRawOutput: policy.uploadRawOutput,
    }),
  );
}
