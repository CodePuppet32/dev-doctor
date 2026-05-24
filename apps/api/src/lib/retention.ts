export const retentionExecuteConfirmation = "delete-old-check-runs";

export interface RetentionOptions {
  days: number;
  mode: "dry-run" | "execute";
  confirm?: string;
  orgId?: string;
}

export interface RetentionCounts {
  checkRuns: number;
  checkResults: number;
}

export function parseRetentionDays(value: string | undefined): number {
  const days = Number.parseInt(value ?? "90", 10);
  if (!Number.isFinite(days) || days <= 0 || days > 3650) {
    throw new Error("Retention days must be a positive integer up to 3650.");
  }
  return days;
}

export function retentionCutoff(days: number, now = new Date()): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export function assertRetentionCanExecute(options: RetentionOptions): void {
  if (
    !Number.isInteger(options.days) ||
    options.days <= 0 ||
    options.days > 3650
  ) {
    throw new Error("Retention days must be a positive integer up to 3650.");
  }
  if (
    options.mode === "execute" &&
    options.confirm !== retentionExecuteConfirmation
  ) {
    throw new Error(
      `Retention execute mode requires --confirm=${retentionExecuteConfirmation}.`,
    );
  }
}

export function retentionSummary(input: {
  mode: "dry-run" | "execute";
  days: number;
  cutoff: Date;
  counts: RetentionCounts;
  orgId?: string;
}) {
  return {
    dryRun: input.mode === "dry-run",
    mode: input.mode,
    retentionDays: input.days,
    orgId: input.orgId ?? null,
    cutoff: input.cutoff.toISOString(),
    [input.mode === "dry-run" ? "wouldDelete" : "deleted"]: input.counts,
    auditLogsRetained: true,
  };
}
