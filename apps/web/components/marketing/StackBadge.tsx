import type { ReactNode } from "react";

export function StackBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warning" | "danger" | "accent";
}) {
  return <span className={`marketing-badge ${tone}`}>{children}</span>;
}
