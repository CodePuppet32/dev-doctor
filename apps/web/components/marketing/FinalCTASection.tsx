import { MarketingIcon } from "./MarketingIcon";

export function FinalCTASection() {
  return (
    <section className="marketing-section final-cta-section" id="final-cta">
      <div className="marketing-container final-cta">
        <div>
          <p className="marketing-eyebrow">
            Ready when the next repo is cloned
          </p>
          <h2>Make your next repo clone boring.</h2>
          <p>
            Give developers one command to diagnose setup issues, and give teams
            a privacy-first view of what keeps breaking.
          </p>
          <div className="hero-actions">
            <a
              className="marketing-button primary large"
              href="/docs#quickstart"
            >
              Try DevDoctor
              <MarketingIcon name="arrow" />
            </a>
            <a className="marketing-button ghost large" href="/demo">
              View demo
            </a>
            <a className="marketing-button ghost large" href="/docs#beta">
              Join design partner beta
            </a>
          </div>
        </div>
        <div className="cta-command" aria-label="DevDoctor local check command">
          <span>$</span>
          <code>devdoctor check --no-upload</code>
        </div>
      </div>
    </section>
  );
}
