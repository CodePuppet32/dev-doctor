import { GradientCard } from "./GradientCard";
import { MarketingIcon } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const loop = [
  "Add .devdoctor.yml",
  "Run devdoctor check",
  "Review issues and fix plans",
  "Upload sanitized results if enabled",
  "Team sees setup health in the dashboard",
];

export function HowItWorksSection() {
  return (
    <section className="marketing-section" id="how-it-works">
      <div className="marketing-container how-grid">
        <div>
          <SectionHeader
            align="left"
            body="The CLI remains useful when the dashboard is off. Team upload is explicit, token-scoped, and sanitized."
            eyebrow="How it works"
            title="A local check loop that can become a team signal."
          />
          <ol className="how-list">
            {loop.map((item) => (
              <li key={item}>
                <MarketingIcon name="check" />
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
        <GradientCard className="code-card reveal-up">
          <div className="code-card-header">
            <span>Quickstart</span>
            <span>bash</span>
          </div>
          <pre>
            <code>{`devdoctor init
devdoctor check --no-upload
devdoctor setup

# Optional sanitized upload
DEVDOCTOR_PROJECT_TOKEN=ddp_... devdoctor check --upload`}</code>
          </pre>
          <div className="command-notes">
            <span>--no-upload always wins</span>
            <span>Upload disabled by default</span>
            <span>No remote execution channel</span>
          </div>
        </GradientCard>
      </div>
    </section>
  );
}
