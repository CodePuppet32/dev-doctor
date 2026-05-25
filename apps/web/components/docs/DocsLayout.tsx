import type { ReactNode } from "react";
import { DocsMobileNav } from "@/components/docs/DocsMobileNav";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { DocsToc } from "@/components/docs/DocsToc";
import {
  getDocsEditUrl,
  getDocsIssueUrl,
  getDocsNav,
  getDocsPager,
  getDocsSearchIndex,
  type LoadedDoc,
} from "@/lib/docs/docs";
import {
  getDocsHref,
  getDocsSection,
  type DocsNavSection,
} from "@/lib/docs/docs-manifest";
import type { MarkdownHeading } from "@/lib/docs/markdown";

interface DocsLayoutProps {
  children: ReactNode;
  currentDoc?: LoadedDoc;
  currentSlug?: string;
  headings?: MarkdownHeading[];
}

export function DocsLayout({
  children,
  currentDoc,
  currentSlug,
  headings = [],
}: DocsLayoutProps) {
  const nav = getDocsNav();
  const searchIndex = getDocsSearchIndex();

  return (
    <div className="docs-site">
      <a className="docs-skip-link" href="#docs-content">
        Skip to docs content
      </a>
      <header className="docs-topbar">
        <a className="docs-brand" href="/docs">
          <span aria-hidden="true">D</span>
          <strong>DevDoctor Docs</strong>
        </a>
        <DocsSearch index={searchIndex} />
        <nav aria-label="Docs utility navigation">
          <a href="/">Product</a>
          <a href="/orgs">Dashboard</a>
          <a href="/docs/security/privacy">Security</a>
        </nav>
      </header>
      <DocsMobileNav currentSlug={currentSlug} nav={nav} />
      <div className="docs-shell">
        <aside className="docs-sidebar">
          <DocsSidebar nav={nav} currentSlug={currentSlug} />
        </aside>
        <main className="docs-main" id="docs-content">
          {currentDoc ? <DocsBreadcrumbs doc={currentDoc} /> : null}
          {children}
          {currentDoc ? <DocsPageFooter doc={currentDoc} /> : null}
        </main>
        <aside className="docs-toc-wrap">
          <DocsToc headings={headings} />
        </aside>
      </div>
    </div>
  );
}

function DocsSidebar({
  currentSlug,
  nav,
}: {
  currentSlug?: string;
  nav: DocsNavSection[];
}) {
  return (
    <nav aria-label="Documentation">
      {nav.map((section) => (
        <section aria-labelledby={`docs-nav-${section.id}`} key={section.id}>
          <h2 id={`docs-nav-${section.id}`}>{section.title}</h2>
          {section.entries.map((entry) => (
            <a
              aria-current={entry.slug === currentSlug ? "page" : undefined}
              className={entry.slug === currentSlug ? "active" : ""}
              href={getDocsHref(entry.slug)}
              key={entry.slug}
            >
              <span>{entry.title}</span>
              {entry.badges?.slice(0, 1).map((badge) => (
                <em key={badge}>{badge}</em>
              ))}
            </a>
          ))}
        </section>
      ))}
    </nav>
  );
}

function DocsBreadcrumbs({ doc }: { doc: LoadedDoc }) {
  const section = getDocsSection(doc.entry.section);

  return (
    <nav aria-label="Breadcrumb" className="docs-breadcrumbs">
      <a href="/docs">Docs</a>
      <span aria-hidden="true">/</span>
      <span>{section?.title ?? doc.entry.section}</span>
      <span aria-hidden="true">/</span>
      <span>{doc.title}</span>
    </nav>
  );
}

function DocsPageFooter({ doc }: { doc: LoadedDoc }) {
  const pager = getDocsPager(doc.entry.slug);

  return (
    <footer className="docs-page-footer">
      <div className="docs-feedback">
        <a href="/docs">Back to docs home</a>
        <a href={getDocsEditUrl(doc.sourcePath)}>Suggest an edit</a>
        <a href={getDocsIssueUrl(doc.sourcePath)}>Report a docs issue</a>
      </div>
      <nav aria-label="Previous and next docs pages" className="docs-pager">
        {pager.previous ? (
          <a className="previous" href={pager.previous.href}>
            <span>Previous</span>
            <strong>{pager.previous.label}</strong>
          </a>
        ) : (
          <span />
        )}
        {pager.next ? (
          <a className="next" href={pager.next.href}>
            <span>Next</span>
            <strong>{pager.next.label}</strong>
          </a>
        ) : null}
      </nav>
    </footer>
  );
}
