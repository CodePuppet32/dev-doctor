import { AnimatedBackground } from "./AnimatedBackground";
import { InteractiveRunDemo } from "./InteractiveRunDemo";
import { MarketingIcon } from "./MarketingIcon";
import { MockDashboard } from "./MockDashboard";
import { StackBadge } from "./StackBadge";

const trustBadges = [
  "Local-first",
  "No remote execution",
  "Secrets never uploaded",
  "Node + Python + Docker",
];

export function HeroSection() {
  return (
    <section className="hero-section" id="top">
      <AnimatedBackground />
      <div className="marketing-container hero-grid">
        <div className="hero-copy reveal-up">
          <StackBadge tone="accent">Provider-based setup health</StackBadge>
          <h1>Make every repo setup-clean.</h1>
          <p>
            DevDoctor checks local developer environments, explains what is
            broken, produces safe fix plans, and optionally uploads sanitized
            setup metadata to a team dashboard.
          </p>
          <div className="hero-actions">
            <a
              className="marketing-button primary large"
              href="/docs#quickstart"
            >
              Try the CLI
              <MarketingIcon name="arrow" />
            </a>
            <a className="marketing-button ghost large" href="/demo">
              View dashboard demo
            </a>
          </div>
          <div className="hero-badges" aria-label="Trust badges">
            {trustBadges.map((badge) => (
              <StackBadge key={badge}>{badge}</StackBadge>
            ))}
          </div>
        </div>
        <div
          className="hero-visual reveal-up delay-1"
          aria-label="DevDoctor product preview"
        >
          <div className="hero-terminal-panel">
            <InteractiveRunDemo />
          </div>
          <div className="hero-dashboard-panel">
            <MockDashboard compact />
          </div>
          <div className="hero-floating-card consent-card">
            <MarketingIcon name="shield" />
            <div>
              <strong>Consent-gated fixes</strong>
              <span>Installs, Docker starts, and migrations stay local.</span>
            </div>
          </div>
          <div className="hero-floating-card upload-card">
            <MarketingIcon name="cloudOff" />
            <div>
              <strong>Sanitized upload</strong>
              <span>Env values, tokens, DSNs, and raw output are blocked.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
