import { GradientCard } from "./GradientCard";
import { MarketingIcon, type MarketingIconName } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const audiences: Array<{
  icon: MarketingIconName;
  type: string;
  problem: string;
  benefit: string;
}> = [
  {
    icon: "terminal",
    type: "New developers",
    problem: "A fresh clone does not run.",
    benefit: "Get unstuck faster with a concrete local diagnosis.",
  },
  {
    icon: "workflow",
    type: "Platform and DevEx teams",
    problem: "Setup blockers repeat across projects.",
    benefit:
      "Find the repos and providers causing the most onboarding friction.",
  },
  {
    icon: "dashboard",
    type: "Engineering managers",
    problem: "Onboarding pain is invisible until delivery slips.",
    benefit:
      "Understand team-level friction without monitoring individual developers.",
  },
  {
    icon: "users",
    type: "Agencies",
    problem: "Every client repo has a different handoff quality.",
    benefit: "Standardize setup checks before work begins.",
  },
  {
    icon: "git",
    type: "Open-source maintainers",
    problem: "Contributors hit local setup failures before their first PR.",
    benefit: "Reduce issue churn with repeatable setup verification.",
  },
  {
    icon: "cloudOff",
    type: "Remote teams",
    problem: "Different machines drift in different ways.",
    benefit: "Make setup reproducible across operating systems and laptops.",
  },
];

export function UseCasesSection() {
  return (
    <section className="marketing-section section-band" id="use-cases">
      <div className="marketing-container">
        <SectionHeader
          body="The CLI helps individuals immediately. The dashboard helps teams see the patterns behind repeated setup failures."
          eyebrow="Use cases"
          title="For developers cloning repos and teams responsible for onboarding them."
        />
        <div className="use-case-grid">
          {audiences.map((audience) => (
            <GradientCard
              className="use-case-card reveal-up"
              key={audience.type}
            >
              <MarketingIcon name={audience.icon} />
              <h3>{audience.type}</h3>
              <p>
                <strong>Problem:</strong> {audience.problem}
              </p>
              <p>
                <strong>Benefit:</strong> {audience.benefit}
              </p>
            </GradientCard>
          ))}
        </div>
      </div>
    </section>
  );
}
