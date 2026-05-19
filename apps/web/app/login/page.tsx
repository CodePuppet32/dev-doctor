export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  return (
    <>
      <h2 className="page-title">Beta Login</h2>
      <p className="page-subtitle">
        Invite-only access for the controlled beta dashboard.
      </p>
      <section className="card">
        <form className="login-form" method="post" action="/api/beta-login">
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Invite code
            <input name="inviteCode" type="password" required />
          </label>
          <label>
            Organization ID
            <input name="orgId" placeholder="optional when configured" />
          </label>
          <button type="submit">Log in</button>
        </form>
        {resolvedSearchParams?.error ? (
          <p className="status-fail">Login failed. Check the invite code.</p>
        ) : null}
      </section>
    </>
  );
}
