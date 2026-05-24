import Link from "next/link";
import { apiGet } from "@/lib/api";

interface WhoamiResponse {
  user: { email: string } | null;
  actor: {
    actor_type: string;
    memberships: Array<{ org_id: string; role: string }>;
  };
}

interface OrgsResponse {
  organizations: Array<{ id: string; name: string; slug: string }>;
}

export async function AppShell({
  children,
  currentOrgId,
}: {
  children: React.ReactNode;
  currentOrgId?: string;
}) {
  const demoOrgId =
    process.env.DEVDOCTOR_DEMO_ORG_ID ?? "00000000-0000-4000-8000-000000000001";
  const me = await apiGet<WhoamiResponse>("/v1/auth/whoami");
  const orgs = (await apiGet<OrgsResponse>("/v1/orgs"))?.organizations ?? [];
  const orgNames = new Map(orgs.map((org) => [org.id, org.name]));
  const orgId = currentOrgId ?? me?.actor.memberships[0]?.org_id ?? demoOrgId;
  return (
    <main className="shell">
      <aside className="sidebar">
        <h1>DevDoctor</h1>
        <nav>
          <Link href="/">Marketing</Link>
          <Link href={`/orgs/${orgId}`}>Org Dashboard</Link>
          <Link href={`/orgs/${orgId}/projects`}>Projects</Link>
          <Link href={`/orgs/${orgId}/settings`}>Settings</Link>
        </nav>
        <div className="session-panel">
          {me?.user ? (
            <>
              <p>{me.user.email}</p>
              {me.actor.memberships.length > 1 ? (
                <div className="org-switcher">
                  {me.actor.memberships.map((membership) => (
                    <Link
                      key={membership.org_id}
                      href={`/orgs/${membership.org_id}`}
                    >
                      {orgNames.get(membership.org_id) ?? "Organization"}
                    </Link>
                  ))}
                </div>
              ) : null}
              <form method="post" action="/api/logout">
                <button type="submit">Logout</button>
              </form>
            </>
          ) : (
            <Link href="/login">Login</Link>
          )}
        </div>
      </aside>
      <section className="content">{children}</section>
    </main>
  );
}
