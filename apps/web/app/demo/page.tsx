import type { Metadata } from "next";
import { InteractiveRunDemo } from "@/components/marketing/InteractiveRunDemo";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { MockDashboard } from "@/components/marketing/MockDashboard";
import { SectionHeader } from "@/components/marketing/SectionHeader";

export const metadata: Metadata = {
  title: "Interactive demo",
  description:
    "Run a realistic mocked DevDoctor setup check and see how local CLI output maps to team dashboard health.",
};

export default function DemoPage() {
  return (
    <main className="marketing-page">
      <MarketingNav />
      <section className="marketing-section docs-hero">
        <div className="marketing-container">
          <SectionHeader
            body="Click Run check to watch a deterministic mocked local setup run. The data is realistic, but no command executes and nothing uploads."
            eyebrow="Interactive demo"
            title="See the DevDoctor loop without touching your machine."
          />
        </div>
      </section>
      <section className="marketing-section section-band" id="dashboard-demo">
        <div className="marketing-container demo-grid">
          <InteractiveRunDemo />
          <div className="demo-dashboard-stack">
            <MockDashboard />
            <div className="demo-note gradient-card">
              <h2>How the mock maps to the product</h2>
              <p>
                The CLI produces local provider checks and a consent-aware fix
                plan. When upload is enabled with a scoped project token, only
                sanitized setup metadata feeds the dashboard health score, top
                failures, and stack badges.
              </p>
            </div>
          </div>
        </div>
      </section>
      <MarketingFooter />
    </main>
  );
}
