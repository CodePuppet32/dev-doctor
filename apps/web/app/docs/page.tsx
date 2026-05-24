import type { Metadata } from "next";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingIcon } from "@/components/marketing/MarketingIcon";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { SectionHeader } from "@/components/marketing/SectionHeader";

export const metadata: Metadata = {
  title: "Docs and quickstart",
  description:
    "DevDoctor quickstart, CLI notes, provider coverage, privacy model, security posture, and beta roadmap.",
};

const docSections = [
  {
    id: "quickstart",
    title: "Quickstart",
    copy: "Start with a local check. Upload remains off unless a developer or CI job explicitly enables it.",
    command: "devdoctor init\ndevdoctor check --no-upload\ndevdoctor setup",
  },
  {
    id: "cli",
    title: "CLI",
    copy: "The CLI detects local setup state, explains failures, and separates safe fixes from consent-required or manual steps.",
    command:
      "devdoctor check --profile api\nDEVDOCTOR_PROJECT_TOKEN=ddp_... devdoctor check --upload",
  },
  {
    id: "providers",
    title: "Providers",
    copy: "Provider-based checks cover Node, Python, Docker Compose, env files, Postgres, Redis, Git, package managers, and monorepo profiles.",
    command:
      "providers: node, python, docker_compose, env_files, postgres, redis, git",
  },
  {
    id: "privacy",
    title: "Privacy",
    copy: "Sanitized uploads block env values, DSNs, tokens, raw command output, and evidence marked sensitive.",
    command:
      "--no-upload always wins\nupload disabled by default\nno remote execution",
  },
  {
    id: "security",
    title: "Security",
    copy: "Project tokens are scoped, auth actions are audited, and the SaaS does not send commands back to developer machines.",
    command:
      "consent: required for installs, service starts, migrations, and repo commands",
  },
  {
    id: "changelog",
    title: "Changelog",
    copy: "Beta builds focus on dashboard health, project tokens, Python support, Postgres integration, and release validation.",
    command: "latest: controlled beta marketing site and interactive demo",
  },
  {
    id: "beta",
    title: "Beta",
    copy: "DevDoctor is positioned for controlled team beta usage with invite-only dashboard access and scoped upload flows.",
    command: "dashboard: invite-only beta\nenterprise controls: roadmap",
  },
  {
    id: "roadmap",
    title: "Roadmap",
    copy: "Roadmap items include stronger enterprise retention controls, optional SSO/OIDC, signed releases, and broader provider coverage.",
    command:
      "coming soon: enterprise auth, retention policies, private deployment options",
  },
];

export default function DocsPage() {
  return (
    <main className="marketing-page">
      <MarketingNav />
      <section className="marketing-section docs-hero">
        <div className="marketing-container">
          <SectionHeader
            body="Concrete starting points for the CLI, dashboard, privacy model, security boundary, beta posture, and roadmap."
            eyebrow="DevDoctor docs"
            title="Run locally first. Upload only what your team chooses."
          />
        </div>
      </section>
      <section className="marketing-section section-band">
        <div className="marketing-container docs-grid">
          {docSections.map((section) => (
            <article
              className="docs-card gradient-card"
              id={section.id}
              key={section.id}
            >
              <MarketingIcon name="terminal" />
              <h2>{section.title}</h2>
              <p>{section.copy}</p>
              <pre>
                <code>{section.command}</code>
              </pre>
            </article>
          ))}
          <article className="docs-card gradient-card" id="terms">
            <MarketingIcon name="audit" />
            <h2>Terms</h2>
            <p>
              Beta access should be treated as evaluation software. Do not use
              placeholder pricing or roadmap items as a production billing
              commitment.
            </p>
          </article>
          <article className="docs-card gradient-card" id="about">
            <MarketingIcon name="activity" />
            <h2>About</h2>
            <p>
              DevDoctor makes repo setup observable by combining local diagnosis
              with optional team-level setup health.
            </p>
          </article>
          <article className="docs-card gradient-card" id="contact">
            <MarketingIcon name="users" />
            <h2>Contact</h2>
            <p>
              For beta access, use the dashboard invite flow or open a GitHub
              issue in the project repository.
            </p>
          </article>
          <article className="docs-card gradient-card" id="community">
            <MarketingIcon name="git" />
            <h2>Community</h2>
            <p>
              GitHub is the current public destination. Other social/community
              channels are placeholders until the beta program opens them.
            </p>
          </article>
        </div>
      </section>
      <MarketingFooter />
    </main>
  );
}
