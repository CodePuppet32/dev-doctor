import { GradientCard } from "./GradientCard";
import { SectionHeader } from "./SectionHeader";

const benefits = [
  {
    metric: "1 command",
    title: "to check setup",
    copy: "Developers get a first diagnosis without reading the entire onboarding guide.",
  },
  {
    metric: "0 secrets",
    title: "uploaded by default",
    copy: "Sensitive env values, DSNs, tokens, and raw output stay out of the dashboard.",
  },
  {
    metric: "Minutes",
    title: "to first diagnosis",
    copy: "The goal is fast clarity: runtime, service, dependency, and env failures in one report.",
  },
  {
    metric: "Team-level",
    title: "setup insight",
    copy: "See recurring blockers without turning DevDoctor into developer surveillance.",
  },
];

const outcomes = [
  "Reduce onboarding time",
  "Catch setup drift earlier",
  "Stop repeating setup support",
  "Make repo health visible",
  "Improve developer confidence",
  "Standardize Node and Python setup",
];

export function BenefitsSection() {
  return (
    <section className="marketing-section section-band">
      <div className="marketing-container">
        <SectionHeader
          body="DevDoctor gives individual developers confidence and gives teams enough aggregate signal to improve the repos themselves."
          eyebrow="Outcomes"
          title="Less setup guessing. More repo health signal."
        />
        <div className="benefit-grid">
          {benefits.map((benefit) => (
            <GradientCard
              className="benefit-card reveal-up"
              key={benefit.metric}
            >
              <strong>{benefit.metric}</strong>
              <h3>{benefit.title}</h3>
              <p>{benefit.copy}</p>
            </GradientCard>
          ))}
        </div>
        <div className="outcome-row" aria-label="Product outcomes">
          {outcomes.map((outcome) => (
            <span key={outcome}>{outcome}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
