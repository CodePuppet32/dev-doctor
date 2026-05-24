import { GradientCard } from "./GradientCard";
import { MarketingIcon, type MarketingIconName } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const features: Array<{
  icon: MarketingIconName;
  title: string;
  copy: string;
}> = [
  {
    icon: "terminal",
    title: "Local-first CLI",
    copy: "Run checks without signing in or depending on the SaaS dashboard.",
  },
  {
    icon: "workflow",
    title: "Provider-based stack detection",
    copy: "Detect Node, Python, Docker Compose, env files, Postgres, Redis, and Git.",
  },
  {
    icon: "shield",
    title: "Safe fix plans",
    copy: "Every action is classified by risk. Installs, Docker starts, and migrations require consent.",
  },
  {
    icon: "lock",
    title: "Privacy-first uploads",
    copy: "Optional sanitized uploads. No env values, DSNs, tokens, or raw command output.",
  },
  {
    icon: "dashboard",
    title: "Team setup dashboard",
    copy: "See project health, top failures, stack tags, and recent setup runs.",
  },
  {
    icon: "python",
    title: "Python and Node onboarding",
    copy: "Detect .venv, uv, Poetry, pip, npm, pnpm, yarn, and version mismatches.",
  },
  {
    icon: "key",
    title: "Project tokens and CLI login",
    copy: "Scoped upload tokens and beta login flows support controlled teams.",
  },
  {
    icon: "audit",
    title: "Audit-ready team controls",
    copy: "Token creation, upload events, and auth actions are logged.",
  },
  {
    icon: "git",
    title: "Monorepo profiles",
    copy: "Run checks by profile for mixed Node and Python repos.",
  },
  {
    icon: "code",
    title: "Demo and CI-ready workflows",
    copy: "Validate configs and upload results from local development or CI.",
  },
];

export function FeatureGrid() {
  return (
    <section className="marketing-section section-band" id="features">
      <div className="marketing-container">
        <SectionHeader
          body="DevDoctor turns repo setup into observable, provider-backed checks with explicit privacy and consent boundaries."
          eyebrow="Features"
          title="Built for real developer environments, not idealized setup docs."
        />
        <div className="feature-grid">
          {features.map((feature) => (
            <GradientCard
              className="feature-card reveal-up"
              key={feature.title}
            >
              <MarketingIcon name={feature.icon} />
              <h3>{feature.title}</h3>
              <p>{feature.copy}</p>
            </GradientCard>
          ))}
        </div>
      </div>
    </section>
  );
}
