import { DocsLayout } from "@/components/docs/DocsLayout";
import { DocsSearch } from "@/components/docs/DocsSearch";
import {
  docsManifest,
  getDocsHref,
  getDocsNav,
  getDocsSearchIndex,
} from "@/lib/docs/docs";

const recommendedPaths = [
  {
    audience: "Individual developer",
    body: "Install the CLI, run a local check, and keep upload disabled until you choose otherwise.",
    links: [
      "getting-started/installation",
      "getting-started/quickstart-local",
      "cli/command-reference",
    ],
  },
  {
    audience: "Team admin",
    body: "Create an optional upload path, manage project tokens, and read aggregate dashboard health.",
    links: [
      "getting-started/quickstart-team-upload",
      "dashboard",
      "dashboard/project-tokens",
    ],
  },
  {
    audience: "Platform/DevEx",
    body: "Standardize repo config, CI checks, provider coverage, and supported stacks.",
    links: ["config/devdoctor-yml", "integrations/github-action", "providers"],
  },
  {
    audience: "Security reviewer",
    body: "Inspect upload safety, evidence sensitivity, tenant isolation, token storage, and retention.",
    links: [
      "security/privacy",
      "security/tenant-isolation",
      "security/data-retention",
    ],
  },
  {
    audience: "Operator",
    body: "Deploy hosted beta safely, validate readiness, run smoke tests, and watch safe metrics.",
    links: ["deployment", "deployment/hosted-beta", "deployment/observability"],
  },
];

const popularPages = [
  "getting-started/installation",
  "getting-started/quickstart-local",
  "cli/command-reference",
  "config/devdoctor-yml",
  "security/privacy",
  "integrations/github-action",
  "deployment",
  "troubleshooting",
];

const safetyHighlights = [
  {
    title: "No remote execution",
    body: "The SaaS has no command channel to laptops or CI runners.",
  },
  {
    title: "--no-upload always wins",
    body: "Local checks work without login, token, network access, or upload.",
  },
  {
    title: "Secrets are blocked",
    body: "Env values, DSNs, token-like strings, raw output, and blocked evidence are rejected.",
  },
];

export function DocsHome() {
  const nav = getDocsNav();
  const searchIndex = getDocsSearchIndex();

  return (
    <DocsLayout>
      <section className="docs-home-hero" id="quickstart">
        <p className="docs-eyebrow">DevDoctor documentation</p>
        <h1>DevDoctor Docs</h1>
        <p>
          Local-first developer environment health docs for developers, team
          admins, platform engineers, operators, and security reviewers.
        </p>
        <DocsSearch index={searchIndex} variant="hero" />
        <div className="docs-hero-actions">
          <a href="/docs/getting-started/quickstart-local">Start locally</a>
          <a href="/docs/security/privacy">Review privacy model</a>
          <a href="/docs/deployment">Deploy hosted beta</a>
        </div>
      </section>

      <section className="docs-safety-strip" aria-label="Privacy guarantees">
        {safetyHighlights.map((item) => (
          <article key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
          </article>
        ))}
      </section>

      <section className="docs-home-section">
        <div className="docs-section-heading">
          <p className="docs-eyebrow">Recommended paths</p>
          <h2>Find the right route through the docs</h2>
        </div>
        <div className="docs-path-grid">
          {recommendedPaths.map((path) => (
            <article className="docs-home-card" key={path.audience}>
              <h3>{path.audience}</h3>
              <p>{path.body}</p>
              <div>
                {path.links.map((slug) => {
                  const entry = docsManifest.find((doc) => doc.slug === slug);
                  return entry ? (
                    <a href={getDocsHref(entry.slug)} key={entry.slug}>
                      {entry.title}
                    </a>
                  ) : null;
                })}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="docs-home-section">
        <div className="docs-section-heading">
          <p className="docs-eyebrow">Popular pages</p>
          <h2>Common starting points</h2>
        </div>
        <div className="docs-popular-grid">
          {popularPages.map((slug) => {
            const entry = docsManifest.find((doc) => doc.slug === slug);
            return entry ? (
              <a
                className="docs-home-card compact"
                href={getDocsHref(entry.slug)}
                key={entry.slug}
              >
                <span>{entry.badges?.[0] ?? "Docs"}</span>
                <strong>{entry.title}</strong>
                <p>{entry.description}</p>
              </a>
            ) : null;
          })}
        </div>
      </section>

      <section className="docs-home-section">
        <div className="docs-section-heading">
          <p className="docs-eyebrow">Sections</p>
          <h2>Browse the documentation set</h2>
        </div>
        <div className="docs-section-grid">
          {nav.map((section) => (
            <article
              className="docs-home-card"
              id={section.id}
              key={section.id}
            >
              <span>{section.entries.length} pages</span>
              <h3>{section.title}</h3>
              <p>{section.description}</p>
              <div>
                {section.entries.slice(0, 4).map((entry) => (
                  <a href={getDocsHref(entry.slug)} key={entry.slug}>
                    {entry.title}
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </DocsLayout>
  );
}
