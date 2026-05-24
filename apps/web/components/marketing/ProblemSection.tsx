import { GradientCard } from "./GradientCard";
import { MarketingIcon, type MarketingIconName } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const problems: Array<{
  icon: MarketingIconName;
  title: string;
  copy: string;
}> = [
  {
    icon: "alert",
    title: "Works on my machine",
    copy: "Setup assumptions live in one developer's shell instead of the repo.",
  },
  {
    icon: "users",
    title: "New hires stuck for days",
    copy: "Onboarding slows down when local failures are discovered one by one.",
  },
  {
    icon: "env",
    title: "Missing .env keys",
    copy: "Required variables drift from examples and block the first run.",
  },
  {
    icon: "node",
    title: "Wrong runtimes",
    copy: "Node, Python, package managers, and virtualenvs mismatch the repo.",
  },
  {
    icon: "docker",
    title: "Docker services unhealthy",
    copy: "Postgres, Redis, and compose services fail silently until app boot.",
  },
  {
    icon: "audit",
    title: "Docs drift from reality",
    copy: "Setup guides age faster than the stack they describe.",
  },
  {
    icon: "workflow",
    title: "CI and local disagree",
    copy: "Teams pass CI while developers still cannot run the repo locally.",
  },
  {
    icon: "activity",
    title: "Repeated support loops",
    copy: "Platform teams answer the same setup questions every week.",
  },
];

export function ProblemSection() {
  return (
    <section className="marketing-section section-band" id="problem">
      <div className="marketing-container">
        <SectionHeader
          body="Most setup pain is not mysterious. It is missing local state, wrong runtimes, unhealthy services, stale docs, and no shared signal."
          eyebrow="The onboarding tax"
          title="Local setup breaks more often than teams admit."
        />
        <div className="problem-grid">
          {problems.map((problem) => (
            <GradientCard
              className="problem-card reveal-up"
              key={problem.title}
            >
              <MarketingIcon name={problem.icon} />
              <h3>{problem.title}</h3>
              <p>{problem.copy}</p>
            </GradientCard>
          ))}
        </div>
      </div>
    </section>
  );
}
