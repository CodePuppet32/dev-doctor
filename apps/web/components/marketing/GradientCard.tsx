import type { ReactNode } from "react";

export function GradientCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`gradient-card ${className}`}>{children}</div>;
}
