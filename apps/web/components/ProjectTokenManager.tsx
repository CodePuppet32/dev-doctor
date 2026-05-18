"use client";

import { useEffect, useState } from "react";
import type { ProjectToken } from "@/lib/api";

const apiBase = (
  process.env.NEXT_PUBLIC_DEVDOCTOR_API_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

export function ProjectTokenManager({
  orgId,
  projectId,
}: {
  orgId: string;
  projectId: string;
}) {
  const [tokens, setTokens] = useState<ProjectToken[]>([]);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [name, setName] = useState("local dev upload");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, []);

  async function refresh() {
    setError(null);
    const response = await fetch(tokenUrl(), { cache: "no-store" });
    if (!response.ok) {
      setError("Unable to load project tokens.");
      return;
    }
    const data = (await response.json()) as { tokens: ProjectToken[] };
    setTokens(data.tokens);
  }

  async function createToken() {
    setError(null);
    setCreatedToken(null);
    const response = await fetch(tokenUrl(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name,
        scopes: ["check_run:write", "project:read", "project:health:read"],
        expiresAt: null,
      }),
    });
    if (!response.ok) {
      setError("Unable to create project token.");
      return;
    }
    const data = (await response.json()) as {
      token: ProjectToken & { token: string };
    };
    setCreatedToken(data.token.token);
    await refresh();
  }

  async function revokeToken(tokenId: string) {
    setError(null);
    const response = await fetch(`${tokenUrl()}/${tokenId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      setError("Unable to revoke project token.");
      return;
    }
    await refresh();
  }

  return (
    <section className="card">
      <h3>Project Tokens</h3>
      <p className="muted">This token is shown once. Store it securely.</p>
      <div className="token-create-row">
        <input
          aria-label="Token name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="button" onClick={() => void createToken()}>
          Create
        </button>
      </div>
      {createdToken ? (
        <div className="created-token">
          <pre className="code-block" aria-label="Created project token">
            {createdToken}
          </pre>
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(createdToken)}
          >
            Copy
          </button>
        </div>
      ) : null}
      {error ? <p className="status-fail">{error}</p> : null}
      {tokens.length === 0 ? (
        <p className="muted">No project tokens yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Prefix</th>
              <th>Scopes</th>
              <th>Last used</th>
              <th>Expires</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map((token) => (
              <tr key={token.id}>
                <td>{token.name}</td>
                <td>
                  {token.prefix}...{token.lastFour}
                </td>
                <td>{token.scopes.join(", ")}</td>
                <td>{formatDate(token.lastUsedAt)}</td>
                <td>{formatDate(token.expiresAt)}</td>
                <td>{token.revokedAt ? "revoked" : "active"}</td>
                <td>
                  <button
                    type="button"
                    disabled={Boolean(token.revokedAt)}
                    onClick={() => void revokeToken(token.id)}
                  >
                    Revoke
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );

  function tokenUrl() {
    return `${apiBase}/v1/orgs/${encodeURIComponent(
      orgId,
    )}/projects/${encodeURIComponent(projectId)}/tokens`;
  }
}

function formatDate(value?: string | null): string {
  if (!value) {
    return "never";
  }
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
