import { GradientCard } from "./GradientCard";
import { MarketingIcon, type MarketingIconName } from "./MarketingIcon";
import { SectionHeader } from "./SectionHeader";

const trustCards: Array<{
  icon: MarketingIconName;
  title: string;
  copy: string;
}> = [
  {
    icon: "terminal",
    title: "Local-first",
    copy: "Checks run on the developer machine by default and remain useful without SaaS login.",
  },
  {
    icon: "cloudOff",
    title: "No remote execution",
    copy: "There is no channel for the dashboard to send commands back to a laptop.",
  },
  {
    icon: "shield",
    title: "Consent-gated fixes",
    copy: "Repo commands, installs, service starts, and migrations require local consent or stay manual.",
  },
  {
    icon: "lock",
    title: "Sanitized evidence",
    copy: "Secrets, env values, DSNs, tokens, and raw command output are blocked from upload.",
  },
  {
    icon: "key",
    title: "Scoped project tokens",
    copy: "Uploads use project-scoped tokens designed for controlled teams and CI workflows.",
  },
  {
    icon: "audit",
    title: "Aggregate digests",
    copy: "Slack delivery is opt-in and limited to project-level setup health, failures, and privacy footer.",
  },
];

export function PrivacySafetySection() {
  return (
    <section className="marketing-section privacy-section" id="privacy">
      <div className="marketing-container privacy-grid">
        <div>
          <SectionHeader
            align="left"
            body="DevDoctor is designed around the trust boundary developers already expect: local machines execute local commands, and team analytics receive only sanitized setup metadata."
            eyebrow="Privacy and safety"
            title="Designed for trust from the first command."
          />
          <div className="privacy-callout">
            <strong>SaaS never supplies commands.</strong>
            <p>
              The dashboard focuses on aggregate setup health, top failures,
              stack tags, and recent sanitized runs. It does not need raw env
              files or developer secrets to be useful.
            </p>
          </div>
        </div>
        <div className="trust-grid">
          {trustCards.map((card) => (
            <GradientCard className="trust-card reveal-up" key={card.title}>
              <MarketingIcon name={card.icon} />
              <h3>{card.title}</h3>
              <p>{card.copy}</p>
            </GradientCard>
          ))}
        </div>
      </div>
    </section>
  );
}
