import { describe, expect, it } from "vitest";
import {
  checkStatuses,
  filterUploadableEvidence,
  fixerRisks,
  severities,
} from "../src/index.js";

describe("shared result contracts", () => {
  it("keeps status and severity enums stable", () => {
    expect(checkStatuses).toEqual([
      "pass",
      "fail",
      "skip",
      "error",
      "not_applicable",
    ]);
    expect(severities).toEqual(["info", "warning", "error", "critical"]);
  });

  it("keeps fixer risk enums stable", () => {
    expect(fixerRisks).toContain("local_write_non_destructive");
    expect(fixerRisks).toContain("destructive_requires_typed_confirmation");
  });

  it("blocks secret values and raw output by default", () => {
    expect(
      filterUploadableEvidence(
        [
          {
            key: "node",
            value: "20.0.0",
            sensitivity: "repo_metadata",
            uploadableByDefault: true,
          },
          {
            key: "DATABASE_URL",
            value: null,
            sensitivity: "sensitive_key_name",
            uploadableByDefault: false,
          },
          {
            key: "token",
            value: "secret",
            sensitivity: "secret_value",
            uploadableByDefault: false,
          },
          {
            key: "stdout",
            value: "raw",
            sensitivity: "raw_output",
            uploadableByDefault: false,
          },
        ],
        {
          uploadMachineName: false,
          uploadUsername: false,
          uploadEnvKeyNames: false,
          uploadRawOutput: false,
        },
      ),
    ).toEqual([
      {
        key: "node",
        value: "20.0.0",
        sensitivity: "repo_metadata",
        uploadableByDefault: true,
      },
    ]);
  });
});
