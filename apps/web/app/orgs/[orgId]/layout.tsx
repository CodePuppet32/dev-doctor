import { AppShell } from "@/components/AppShell";

export default async function OrgDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;
  return <AppShell currentOrgId={orgId}>{children}</AppShell>;
}
