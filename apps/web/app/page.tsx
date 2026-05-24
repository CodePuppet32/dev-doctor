import Link from "next/link";

const stacks = [
  "Node",
  "Python",
  "Docker Compose",
  "env files",
  "Postgres",
  "Redis",
  "Git",
];

const faqs = [
  {
    question: "Does the CLI require login?",
    answer:
      "No. DevDoctor runs locally without network access or auth. Upload is optional.",
  },
  {
    question: "Can the SaaS run commands in my repo?",
    answer:
      "No. Checks run on the developer machine or CI runner. The hosted dashboard cannot supply commands.",
  },
  {
    question: "What gets uploaded?",
    answer:
      "Only sanitized, classified check results when a user or CI job opts in with a scoped token.",
  },
  {
    question: "Is this enterprise-ready?",
    answer:
      "Controlled beta is focused on pilot teams. SSO, billing, and enterprise workflows are roadmap items.",
  },
];

export default function HomePage() {
  return (
    <main className="marketing">
      <nav className="marketing-nav" aria-label="DevDoctor">
        <Link className="brand" href="/">
          DevDoctor
        </Link>
        <div>
          <a href="#how-it-works">How it works</a>
          <a href="#privacy">Privacy</a>
          <a href="#pricing">Pricing</a>
          <Link href="/login">Dashboard</Link>
        </div>
      </nav>

      <section className="marketing-hero">
        <div className="hero-copy">
          <p className="eyebrow">Controlled beta for setup-clean teams</p>
          <h1>DevDoctor</h1>
          <p>
            Local-first developer environment health checks for Node, Python,
            Docker Compose, env files, Postgres, Redis, and Git, with optional
            aggregate team visibility.
          </p>
          <div className="hero-actions">
            <a href="#quickstart">Try local CLI</a>
            <Link href="/login">View dashboard demo</Link>
          </div>
        </div>
        <div className="terminal-mockup" aria-label="DevDoctor CLI preview">
          <div>$ devdoctor check --json --no-upload</div>
          <div className="terminal-ok">node.version pass</div>
          <div className="terminal-warn">docker.compose warning</div>
          <div className="terminal-ok">env.required pass</div>
          <div className="terminal-note">Upload skipped by --no-upload</div>
        </div>
      </section>

      <section className="marketing-band problem-band">
        <div>
          <p className="eyebrow">Problem</p>
          <h2>
            Local setup failures are expensive because they are invisible.
          </h2>
        </div>
        <p>
          DevDoctor gives maintainers a repeatable local check, safer fix plans,
          and a privacy-preserving dashboard for recurring team setup issues.
        </p>
      </section>

      <section className="marketing-grid" id="how-it-works">
        {[
          [
            "Run locally",
            "Developers run checks on their own machine or in CI.",
          ],
          [
            "Review safely",
            "Secrets, raw output, DSNs, and env values stay blocked.",
          ],
          [
            "Upload optionally",
            "Scoped project tokens can send sanitized aggregate results.",
          ],
          [
            "Act as a team",
            "Dashboards show project health and recurring failures.",
          ],
        ].map(([title, body]) => (
          <article key={title}>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>

      <section className="showcase">
        <div className="dashboard-mockup">
          <div className="mock-row">
            <span>Setup health</span>
            <strong>82</strong>
          </div>
          <div className="mock-bars">
            <span />
            <span />
            <span />
          </div>
          <div className="mock-list">
            <span>node.version</span>
            <span>docker.compose</span>
            <span>python.venv</span>
          </div>
        </div>
        <div>
          <p className="eyebrow">Product showcase</p>
          <h2>Useful without auth. Better with team context.</h2>
          <p>
            The CLI remains the primary workflow. The hosted dashboard is an
            optional control-plane view for pilot teams that want top failures,
            stack summaries, and project-level health over time.
          </p>
          <div className="stack-cloud">
            {stacks.map((stack) => (
              <span key={stack}>{stack}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-band" id="privacy">
        <div>
          <p className="eyebrow">Privacy and safety</p>
          <h2>No remote execution. No SaaS command channel.</h2>
        </div>
        <p>
          Upload is opt-in, `--no-upload` always wins, project tokens are
          scoped, and aggregate views avoid individual developer ranking or
          machine identifiers by default.
        </p>
      </section>

      <section className="pricing" id="pricing">
        {[
          ["Starter", "Local CLI for individuals and small repos.", "Beta"],
          ["Pro", "Optional team dashboard and PR checks.", "Pilot"],
          [
            "Enterprise",
            "Roadmap: SSO, compliance, and larger admin controls.",
            "Roadmap",
          ],
        ].map(([name, body, label]) => (
          <article key={name}>
            <span>{label}</span>
            <h3>{name}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>

      <section className="testimonials">
        <blockquote>
          “DevDoctor showed us which setup failures were recurring without
          turning local machines into telemetry sources.”
        </blockquote>
        <blockquote>
          “The CI check gave contributors a fast answer before review.”
        </blockquote>
      </section>

      <section className="faq">
        <h2>FAQ</h2>
        {faqs.map((item) => (
          <details key={item.question}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </section>

      <section className="final-cta" id="quickstart">
        <h2>Start with a local-only check.</h2>
        <pre>
          devdoctor init{"\n"}devdoctor doctor{"\n"}devdoctor check --no-upload
        </pre>
        <div className="hero-actions">
          <Link href="/login">Start controlled beta</Link>
          <a href="/docs/cli-distribution.md">Read install docs</a>
        </div>
      </section>

      <footer className="marketing-footer">
        <span>DevDoctor controlled beta</span>
        <span>Local-first environment health</span>
      </footer>
    </main>
  );
}
