import { AppShell } from "@/components/AppShell";

export default function OrgsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
