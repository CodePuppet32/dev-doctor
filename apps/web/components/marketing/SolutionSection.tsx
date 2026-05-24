import { GradientCard } from "./GradientCard";
import { MarketingIcon, type MarketingIconName } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const steps: Array<{
  icon: MarketingIconName;
  label: string;
  title: string;
  copy: string;
}> = [
  {
    icon: "terminal",
    label: "01",
    title: "Run locally",
    copy: "Start with devdoctor check. No dashboard login is required for local diagnosis.",
  },
  {
    icon: "workflow",
    label: "02",
    title: "Detect the stack",
    copy: "Providers inspect Node, Python, Docker Compose, env files, Postgres, Redis, and Git.",
  },
  {
    icon: "shield",
    label: "03",
    title: "Review the fix plan",
    copy: "Read-only checks, consent-required actions, and manual steps are separated by risk.",
  },
  {
    icon: "dashboard",
    label: "04",
    title: "Upload if enabled",
    copy: "Sanitized setup results power project health, top failures, and stack badges.",
  },
];

export function SolutionSection() {
  return (
    <section className="marketing-section" id="solution">
      <div className="marketing-container">
        <SectionHeader
          body="DevDoctor keeps the value local first, then gives teams an optional privacy-preserving view of what keeps breaking."
          eyebrow="The DevDoctor loop"
          title="One command to see what is broken, what is safe to fix, and what needs approval."
        />
        <div className="workflow-grid">
          {steps.map((step) => (
            <GradientCard className="workflow-card reveal-up" key={step.title}>
              <span className="step-label">{step.label}</span>
              <MarketingIcon name={step.icon} />
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </GradientCard>
          ))}
        </div>
        <div className="principle-strip reveal-up">
          <span>Local value works without login.</span>
          <span>Upload is optional.</span>
          <span>SaaS never sends commands to your machine.</span>
        </div>
      </div>
    </section>
  );
}
