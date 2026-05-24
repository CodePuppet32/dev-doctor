import { GradientCard } from "./GradientCard";
import { MarketingIcon } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const plans = [
  {
    name: "Starter",
    price: "Free",
    note: "For individuals and open source",
    cta: "Start local",
    featured: false,
    features: [
      "Local CLI",
      "Node and Python checks",
      "Docker and env checks",
      "Local fix plans",
      "Limited dashboard access",
    ],
  },
  {
    name: "Pro",
    price: "$99/team/month",
    note: "Beta pricing for small teams",
    cta: "Start team beta",
    featured: true,
    features: [
      "Team dashboard",
      "Project health",
      "Top failures",
      "Project tokens",
      "Audit logs",
      "Monorepo profiles",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    note: "For larger teams with security requirements",
    cta: "Book a demo",
    featured: false,
    features: [
      "SSO/OIDC on the roadmap",
      "Advanced retention options",
      "Private deployment options later",
      "Policy controls",
      "Priority support",
    ],
  },
];

export function PricingSection() {
  return (
    <section className="marketing-section section-band" id="pricing">
      <div className="marketing-container">
        <SectionHeader
          body="Simple beta-friendly plans while the product matures. No billing backend is wired into this marketing page."
          eyebrow="Pricing"
          title="Start with local setup checks. Add team visibility when it matters."
        />
        <div className="pricing-grid">
          {plans.map((plan) => (
            <GradientCard
              className={`pricing-card reveal-up ${plan.featured ? "featured" : ""}`}
              key={plan.name}
            >
              {plan.featured ? (
                <span className="popular-label">Most Popular</span>
              ) : null}
              <h3>{plan.name}</h3>
              <strong>{plan.price}</strong>
              <p>{plan.note}</p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <MarketingIcon name="check" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <a
                className={`marketing-button ${plan.featured ? "primary" : "ghost"}`}
                href={
                  plan.name === "Starter" ? "/docs#quickstart" : "#final-cta"
                }
              >
                {plan.cta}
              </a>
            </GradientCard>
          ))}
        </div>
        <p className="pricing-note">
          Pricing is placeholder beta positioning and does not enable payment
          flows in this build.
        </p>
      </div>
    </section>
  );
}
