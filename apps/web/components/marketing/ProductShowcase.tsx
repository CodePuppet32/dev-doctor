"use client";

import { useState } from "react";
import { GradientCard } from "./GradientCard";
import { MockDashboard } from "./MockDashboard";
import { MockTerminal } from "./MockTerminal";
import { SectionHeader } from "./SectionHeader";
import { StackBadge } from "./StackBadge";

const tabs = [
  {
    id: "cli",
    label: "CLI",
    title: "Readable local diagnosis",
    copy: "The CLI shows passes, failures, warnings, and a fix plan before anything changes.",
    badges: ["check", "setup", "fix plan"],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    title: "Project health for teams",
    copy: "Health cards, top failures, stack tags, and recent runs help DevEx teams decide what to fix first.",
    badges: ["health", "failures", "runs"],
  },
  {
    id: "python",
    label: "Python",
    title: "Python onboarding checks",
    copy: "Detect virtualenvs, uv, Poetry, pip, pyproject metadata, migrations, and version mismatches.",
    badges: [".venv", "uv", "Poetry"],
  },
  {
    id: "node",
    label: "Node",
    title: "Node and package manager checks",
    copy: "Validate npm, pnpm, yarn, lockfiles, Node versions, install state, and repo profiles.",
    badges: ["npm", "pnpm", "yarn"],
  },
  {
    id: "privacy",
    label: "Privacy",
    title: "Sanitized evidence only",
    copy: "Uploads block env values, DSNs, tokens, raw output, and any evidence marked as sensitive.",
    badges: ["no secrets", "scoped tokens", "audit logs"],
  },
] as const;

export function ProductShowcase() {
  const [activeId, setActiveId] = useState<(typeof tabs)[number]["id"]>("cli");
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  return (
    <section className="marketing-section" id="product">
      <div className="marketing-container">
        <SectionHeader
          body="DevDoctor connects local checks to team visibility without turning the SaaS into a remote control plane."
          eyebrow="Product showcase"
          title="CLI evidence and dashboard insight in the same workflow."
        />
        <div className="showcase-shell reveal-up">
          <div
            className="showcase-tabs"
            role="tablist"
            aria-label="Product showcase tabs"
          >
            {tabs.map((tab) => (
              <button
                aria-controls={`panel-${tab.id}`}
                aria-selected={active.id === tab.id}
                className={active.id === tab.id ? "active" : ""}
                id={`tab-${tab.id}`}
                key={tab.id}
                onClick={() => setActiveId(tab.id)}
                role="tab"
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div
            aria-labelledby={`tab-${active.id}`}
            className="showcase-panel"
            id={`panel-${active.id}`}
            role="tabpanel"
          >
            <div className="showcase-copy">
              <h3>{active.title}</h3>
              <p>{active.copy}</p>
              <div className="showcase-badges">
                {active.badges.map((badge) => (
                  <StackBadge tone="accent" key={badge}>
                    {badge}
                  </StackBadge>
                ))}
              </div>
            </div>
            <GradientCard className="showcase-visual">
              {active.id === "dashboard" || active.id === "privacy" ? (
                <MockDashboard />
              ) : (
                <MockTerminal compact />
              )}
            </GradientCard>
          </div>
        </div>
      </div>
    </section>
  );
}
