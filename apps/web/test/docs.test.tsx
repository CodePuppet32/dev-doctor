import { existsSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DocsSlugPage, { generateMetadata } from "../app/docs/[...slug]/page";
import DocsPage from "../app/docs/page";
import { DocsSearch } from "../components/docs/DocsSearch";
import {
  docsManifest,
  getDocBySlug,
  getDocsSearchIndex,
  getDocsStaticParams,
  getRepoRoot,
} from "../lib/docs/docs";
import { transformMarkdownLink } from "../lib/docs/markdown";

beforeEach(() => {
  class MockIntersectionObserver {
    disconnect() {}
    observe() {}
    unobserve() {}
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("docs manifest", () => {
  it("allowlists expected public docs and excludes private review docs", () => {
    const slugs = docsManifest.map((entry) => entry.slug);
    expect(slugs).toContain("cli/command-reference");
    expect(slugs).toContain("config/devdoctor-yml");
    expect(slugs).toContain("security/privacy");
    expect(slugs).toContain("deployment");
    expect(slugs).not.toContain("reviews/security-and-privacy-review");
    expect(
      docsManifest.every((entry) => !entry.source.startsWith("docs/reviews/")),
    ).toBe(true);
  });

  it("has unique slugs and existing source files", () => {
    const root = getRepoRoot();
    const slugs = new Set<string>();
    for (const entry of docsManifest) {
      expect(slugs.has(entry.slug)).toBe(false);
      slugs.add(entry.slug);
      expect(existsSync(join(root, entry.source))).toBe(true);
    }
  });
});

describe("docs loader and links", () => {
  it("loads a known docs page and extracts title plus headings", () => {
    const doc = getDocBySlug("cli/command-reference");
    expect(doc?.title).toBe("CLI Command Reference");
    expect(
      doc?.headings.some((heading) => heading.text === "Global Behavior"),
    ).toBe(true);
    expect(doc?.plainText).toContain("devdoctor check");
  });

  it("transforms public markdown links and suppresses private docs routes", () => {
    expect(
      transformMarkdownLink(
        "../config/devdoctor-yml.md",
        "docs/cli/command-reference.md",
      ),
    ).toBe("/docs/config/devdoctor-yml");
    expect(
      transformMarkdownLink(
        "../reviews/security-and-privacy-review.md",
        "docs/security/privacy.md",
      ),
    ).toBeNull();
  });
});

describe("docs routes", () => {
  it("renders the docs home with search, recommended paths, and sections", () => {
    const html = renderToStaticMarkup(<DocsPage />);
    expect(html).toContain("DevDoctor Docs");
    expect(html).toContain("Recommended paths");
    expect(html).toContain("Security And Privacy");
    expect(html).toContain("Search DevDoctor docs");
  });

  it("renders known docs pages with sidebar, TOC, code blocks, and callouts", async () => {
    const cliHtml = renderToStaticMarkup(
      await DocsSlugPage({
        params: Promise.resolve({ slug: ["cli", "command-reference"] }),
      }),
    );
    expect(cliHtml).toContain("CLI Command Reference");
    expect(cliHtml).toContain("On this page");
    expect(cliHtml).toContain("Copy");
    expect(cliHtml).toContain("Docs menu");

    const configHtml = renderToStaticMarkup(
      await DocsSlugPage({
        params: Promise.resolve({ slug: ["config", "devdoctor-yml"] }),
      }),
    );
    expect(configHtml).toContain(".devdoctor.yml");
    expect(configHtml).toContain("docs-callout warning");
    expect(configHtml).toContain("docs-callout privacy");

    const securityHtml = renderToStaticMarkup(
      await DocsSlugPage({
        params: Promise.resolve({ slug: ["security", "privacy"] }),
      }),
    );
    expect(securityHtml).toContain("No remote execution");
    expect(securityHtml).toContain("Tenant Isolation");
  });

  it("generates static params and metadata for public docs only", async () => {
    expect(getDocsStaticParams()).toContainEqual({
      slug: ["cli", "command-reference"],
    });
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: ["security", "privacy"] }),
    });
    expect(metadata.title).toBe("Privacy And Security");
    expect(metadata.alternates?.canonical).toBe("/docs/security/privacy");
  });

  it("does not resolve unknown or private review docs", async () => {
    expect(getDocBySlug("reviews/security-and-privacy-review")).toBeNull();
    await expect(
      DocsSlugPage({
        params: Promise.resolve({
          slug: ["reviews", "security-and-privacy-review"],
        }),
      }),
    ).rejects.toThrow("404");
  });
});

describe("docs search", () => {
  it("indexes public docs only and finds privacy and CLI queries", () => {
    const index = getDocsSearchIndex();
    expect(index.some((item) => item.slug === "security/privacy")).toBe(true);
    expect(index.some((item) => item.slug.startsWith("reviews/"))).toBe(false);

    render(<DocsSearch index={index} variant="hero" />);
    const input = screen.getByPlaceholderText("Search DevDoctor docs...");
    fireEvent.change(input, { target: { value: "no remote execution" } });
    expect(
      screen.getByRole("link", { name: /Privacy And Security/ }),
    ).toBeTruthy();

    fireEvent.change(input, { target: { value: "devdoctor check" } });
    expect(
      screen.getByRole("link", { name: /CLI Command Reference/ }),
    ).toBeTruthy();
  });
});
