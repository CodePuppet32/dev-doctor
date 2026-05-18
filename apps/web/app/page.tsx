import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

interface OrgsResponse {
  organizations: Array<{ id: string; name: string; slug: string }>;
}

export default async function HomePage() {
  const data = await apiGet<OrgsResponse>("/v1/orgs");
  const orgs = data?.organizations ?? [];
  return (
    <>
      <PrivacyNotice />
      <h2 className="page-title">Setup Health</h2>
      <p className="page-subtitle">
        Aggregate local setup readiness across projects, without named developer
        visibility by default.
      </p>
      {orgs.length === 0 ? (
        <EmptyState
          title="No organization data"
          body="Start the local API, run the demo seed, then upload a sanitized check run to populate setup health."
        />
      ) : (
        <section className="card">
          <h3>Organizations</h3>
          <ul className="stacked-list">
            {orgs.map((org) => (
              <li key={org.id}>
                <Link href={`/orgs/${org.id}`}>{org.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
