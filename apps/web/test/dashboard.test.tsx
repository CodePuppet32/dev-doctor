import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import LoginPage from "../app/login/page";
import { CheckResultList } from "../components/CheckResultList";
import { CheckRunTable } from "../components/CheckRunTable";
import { EmptyState } from "../components/EmptyState";
import { PrivacyNotice } from "../components/PrivacyNotice";
import { ProjectTokenManager } from "../components/ProjectTokenManager";
import { RunFilters } from "../components/RunFilters";
import { StackBadges } from "../components/StackBadges";
import { TopFailuresList } from "../components/TopFailuresList";
import { UploadInstructions } from "../components/UploadInstructions";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("dashboard UI", () => {
  it("renders the beta login page", async () => {
    const html = renderToStaticMarkup(
      await LoginPage({ searchParams: Promise.resolve({}) }),
    );
    expect(html).toContain("Beta Login");
    expect(html).toContain("/api/beta-login");
  });

  it("manages project tokens through same-origin proxy routes", async () => {
    const fullToken = "ddp_full_token_shown_once_1234567890";
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        const method = init?.method ?? "GET";
        if (method === "POST") {
          return jsonResponse(
            {
              token: {
                id: "token-created",
                name: "local dev upload",
                prefix: "ddp_created",
                lastFour: "7890",
                scopes: ["check_run:write"],
                revokedAt: null,
                lastUsedAt: null,
                createdAt: "2026-01-01T00:00:00.000Z",
                token: fullToken,
              },
            },
            201,
          );
        }
        if (method === "DELETE") {
          return jsonResponse({ token: { id: "token-1", revokedAt: "now" } });
        }
        return jsonResponse({
          tokens: [
            {
              id: "token-1",
              name: "local dev upload",
              prefix: "ddp_listed",
              lastFour: "abcd",
              scopes: ["check_run:write", "project:read"],
              revokedAt: null,
              lastUsedAt: null,
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<ProjectTokenManager orgId="org-1" projectId="project-1" />);

    expect(await screen.findByText("ddp_listed...abcd")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(
      (await screen.findByLabelText("Created project token")).textContent,
    ).toContain(fullToken);
    expect((document.body.textContent ?? "").split(fullToken)).toHaveLength(2);
    expect(
      fetchMock.mock.calls.every(([input]) =>
        String(input).startsWith("/api/orgs/org-1/projects/project-1/tokens"),
      ),
    ).toBe(true);
    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).includes("localhost:4000"),
      ),
    ).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([input, init]) =>
            String(input) ===
              "/api/orgs/org-1/projects/project-1/tokens/token-1" &&
            init?.method === "DELETE",
        ),
      ).toBe(true),
    );
  });

  it("renders run filters with query-backed field names", () => {
    render(
      <RunFilters
        values={{
          provider_id: "node",
          status: "fail",
          severity: "error",
          run_type: "check",
          profile: "api",
          branch: "main",
          from: "2026-01-01T00:00:00.000Z",
          to: "2026-01-02T00:00:00.000Z",
        }}
      />,
    );
    const form = screen.getByRole("form", { name: "Run filters" });
    expect(form.getAttribute("method")).toBe("get");
    expect(screen.getByDisplayValue("node").getAttribute("name")).toBe(
      "provider_id",
    );
    expect(screen.getByDisplayValue("main").getAttribute("name")).toBe(
      "branch",
    );
  });

  it("renders empty states for no orgs, no projects, no runs, and filtered runs", () => {
    const { rerender } = render(
      <EmptyState
        title="No organization data"
        body="Start the local API to populate setup health."
      />,
    );
    expect(screen.getByText("No organization data")).toBeTruthy();

    rerender(<EmptyState title="No projects" body="Seed a project." />);
    expect(screen.getByText("No projects")).toBeTruthy();

    rerender(<CheckRunTable runs={[]} orgId="org-1" projectId="project-1" />);
    expect(
      screen.getByText("No sanitized check runs have been uploaded yet."),
    ).toBeTruthy();

    rerender(
      <CheckRunTable runs={[]} orgId="org-1" projectId="project-1" filtered />,
    );
    expect(
      screen.getByText("No sanitized check runs match the selected filters."),
    ).toBeTruthy();
  });

  it("renders privacy notice and stack badge provider filter links", () => {
    render(
      <>
        <PrivacyNotice />
        <StackBadges
          stacks={["Node", "Python", "Docker Compose"]}
          orgId="org-1"
          projectId="project-1"
        />
      </>,
    );
    expect(
      screen.getByText(
        /Developer identifiers are hidden unless explicitly enabled/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Node" }).getAttribute("href"),
    ).toBe("/orgs/org-1/projects/project-1/runs?provider_id=node");
    expect(
      screen.getByRole("link", { name: "Python" }).getAttribute("href"),
    ).toBe("/orgs/org-1/projects/project-1/runs?provider_id=python_runtime");
  });

  it("keeps dashboard surfaces aggregate-only and sanitized by default", () => {
    render(
      <>
        <PrivacyNotice />
        <CheckRunTable
          orgId="org-1"
          projectId="project-1"
          runs={[
            {
              id: "run-1",
              run_id: "cli-20260101T000000Z",
              run_type: "check",
              status: "fail",
              profile_name: "api",
              summary: { pass: 1, fail: 1, error: 0 },
              providers: [],
              stack_tags: ["Node"],
              started_at: "2026-01-01T00:00:00.000Z",
              completed_at: "2026-01-01T00:00:01.000Z",
              created_at: "2026-01-01T00:00:01.000Z",
              results: [],
            },
          ]}
        />
        <CheckResultList
          results={[
            {
              id: "result-1",
              check_id: "env.required",
              provider_id: "env_files",
              category: "environment",
              status: "fail",
              severity: "error",
              message: "missing required env",
              fix_available: true,
              fix_risk: "manual_only",
              evidence: [
                {
                  key: "DATABASE_URL",
                  sensitivity: "secret_value",
                },
              ],
            },
          ]}
        />
        <TopFailuresList
          failures={[
            {
              checkId: "env.required",
              providerId: "env_files",
              category: "environment",
              severity: "error",
              count: 3,
              recommendation: "Review required environment setup.",
            },
          ]}
        />
        <UploadInstructions orgId="org-1" projectId="project-1" />
      </>,
    );

    const text = document.body.textContent ?? "";
    expect(text).toContain("Aggregate setup health");
    expect(text).toContain("Uploads are optional and sanitized");
    expect(text).toContain("env.required");
    expect(text).toContain("env_files");
    expect(text).not.toMatch(/Alice|Bob|machine-[0-9]+|laptop/i);
    expect(text).not.toContain("postgresql://user:secret@localhost/db");
    expect(text).not.toMatch(/ddp_[A-Za-z0-9_./:+-]{8,}/);
    expect(text).not.toContain("raw command output");
  });
});
