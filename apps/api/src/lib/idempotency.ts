export function idempotencyKey(
  headers: Record<string, unknown>,
): string | undefined {
  const value = headers["idempotency-key"];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}
