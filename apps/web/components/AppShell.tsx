import Link from "next/link";

export function AppShell({ children }: { children: React.ReactNode }) {
  const demoOrgId =
    process.env.DEVDOCTOR_DEMO_ORG_ID ?? "00000000-0000-4000-8000-000000000001";
  return (
    <main className="shell">
      <aside className="sidebar">
        <h1>DevDoctor</h1>
        <nav>
          <Link href="/">Overview</Link>
          <Link href={`/orgs/${demoOrgId}`}>Org Dashboard</Link>
          <Link href={`/orgs/${demoOrgId}/projects`}>Projects</Link>
          <Link href={`/orgs/${demoOrgId}/settings`}>Settings</Link>
        </nav>
      </aside>
      <section className="content">{children}</section>
    </main>
  );
}
