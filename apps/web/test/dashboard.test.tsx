import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import LoginPage from "../app/login/page";
import HomePage from "../app/page";
import { CheckRunTable } from "../components/CheckRunTable";
import { EmptyState } from "../components/EmptyState";
import { PrivacyNotice } from "../components/PrivacyNotice";
import { ProjectTokenManager } from "../components/ProjectTokenManager";
import { RunFilters } from "../components/RunFilters";
import { StackBadges } from "../components/StackBadges";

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
  it("renders the marketing landing page with privacy and pricing cues", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain("DevDoctor");
    expect(html).toContain("Try local CLI");
    expect(html).toContain("No remote execution");
    expect(html).toContain("Starter");
    expect(html).toContain("Enterprise");
  });

  it("renders the beta login page", async () => {
    const loginPage = await LoginPage({ searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(loginPage);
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
});
