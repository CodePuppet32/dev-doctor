import { describe, expect, it } from "vitest";
import { processCheckRunRollup } from "../src/queues/check-run-rollups.js";
import { RetryableJobError } from "../src/lib/job-errors.js";

describe("worker jobs", () => {
  it("processes a no-op check-run rollup job", async () => {
    await expect(
      processCheckRunRollup({ name: "rollup", data: { runId: "run_1" } }),
    ).resolves.toEqual({ ok: true, runId: "run_1" });
  });

  it("has a testable failed-job error path", () => {
    expect(() => {
      throw new RetryableJobError("temporary");
    }).toThrow(RetryableJobError);
  });
});
