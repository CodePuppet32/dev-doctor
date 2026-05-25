"use client";

import { useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { InteractiveRunDemo } from "./InteractiveRunDemo";
import { MarketingIcon, type MarketingIconName } from "./MarketingIcon";
import { MockDashboard } from "./MockDashboard";
import { StackBadge } from "./StackBadge";

const trustBadges = [
  "Local-first",
  "No remote execution",
  "Secrets never uploaded",
  "Node + Python + Docker",
];

const painPoints = [
  "New hires lose days to missing env keys.",
  "Node, Python, package managers, and services drift quietly.",
  "Platform teams answer the same setup questions repeatedly.",
  "Setup docs are static while local machines keep changing.",
];

const storySteps = [
  {
    id: "scan",
    label: "01",
    title: "Scan the repo locally",
    copy: "DevDoctor detects providers, profiles, required env keys, runtime versions, dependencies, Docker services, Postgres, Redis, and Git state without requiring dashboard login.",
    visual: "Provider graph",
    metric: "7 providers",
  },
  {
    id: "explain",
    label: "02",
    title: "Explain what is broken",
    copy: "Every result is grouped by provider and severity so developers can immediately see what blocks the first successful run.",
    visual: "Failure map",
    metric: "3 blockers",
  },
  {
    id: "fix",
    label: "03",
    title: "Separate safe fixes from consent",
    copy: "Read-only checks stay automatic. Installs, service starts, migrations, and repo commands require local consent or remain manual.",
    visual: "Fix plan",
    metric: "2 approvals",
  },
  {
    id: "learn",
    label: "04",
    title: "Turn sanitized runs into team insight",
    copy: "Optional uploads power setup health, top failures, stack badges, and recurring onboarding blockers without sending secrets or remote commands.",
    visual: "Team health",
    metric: "84/100",
  },
];

const featureCards: Array<{
  icon: MarketingIconName;
  title: string;
  copy: string;
  detail: string;
  stat: string;
}> = [
  {
    icon: "terminal",
    title: "Local-first CLI",
    copy: "Run checks before logging into anything.",
    detail:
      "The CLI provides immediate value on a fresh clone. Developers can run setup checks, review evidence, and inspect fix plans with upload disabled.",
    stat: "--no-upload",
  },
  {
    icon: "workflow",
    title: "Provider-based stack detection",
    copy: "Node, Python, Docker, env, services, and Git.",
    detail:
      "Provider-based detection lets each stack own its checks while still producing one coherent setup report for mixed repos and monorepos.",
    stat: "10 providers",
  },
  {
    icon: "shield",
    title: "Consent-aware fixes",
    copy: "Risk-classified actions stay under local control.",
    detail:
      "DevDoctor separates safe read-only checks from actions that need consent, including package installs, Docker starts, migrations, and repo commands.",
    stat: "Risk model",
  },
  {
    icon: "lock",
    title: "Sanitized upload",
    copy: "Team dashboards without secrets.",
    detail:
      "Secrets, env values, DSNs, tokens, raw command output, and blocked sensitive evidence are not uploaded to the dashboard.",
    stat: "0 secrets",
  },
  {
    icon: "dashboard",
    title: "Setup health dashboard",
    copy: "See project health and top setup failures.",
    detail:
      "Teams get a health score, stack tags, recurring failures, recent runs, and project-level setup posture without monitoring individual developers by default.",
    stat: "84/100",
  },
  {
    icon: "python",
    title: "Node and Python onboarding",
    copy: "Modern runtime and package manager checks.",
    detail:
      "Detect .venv, uv, Poetry, pip, npm, pnpm, yarn, Node versions, Python versions, and lockfile/install mismatches.",
    stat: "Multi-stack",
  },
];

const useCases = [
  {
    type: "New developers",
    headline: "Know why the clone fails before asking for help.",
    detail:
      "A local check explains missing env keys, unhealthy services, runtime mismatches, and dependency gaps in one pass.",
  },
  {
    type: "Platform teams",
    headline: "Find the recurring blockers worth fixing first.",
    detail:
      "Top failures and setup health show which repos are causing repeated onboarding friction across the team.",
  },
  {
    type: "Engineering managers",
    headline: "See onboarding friction without developer surveillance.",
    detail:
      "The dashboard focuses on project health and aggregate setup failures rather than raw command output or individual secret-bearing data.",
  },
  {
    type: "Agencies and maintainers",
    headline: "Standardize handoffs across many repos.",
    detail:
      "Profiles, provider checks, and local-first reports create a repeatable handoff quality bar for client work and contributors.",
  },
];

const productTabs = [
  {
    id: "cli",
    label: "CLI",
    title: "A check run that feels like a diagnosis, not a log dump.",
    copy: "Passes, warnings, failures, and consent-required fixes stream into a clear local report.",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    title: "Team setup health without remote control.",
    copy: "Optional sanitized uploads become project health, top failures, stack badges, and recent run history.",
  },
  {
    id: "privacy",
    label: "Privacy",
    title: "A hard boundary around developer machines.",
    copy: "No remote execution. No SaaS-supplied commands. No env values, DSNs, tokens, or raw command output.",
  },
] as const;

const plans = [
  {
    name: "Starter",
    price: "Free",
    note: "For individuals and open source",
    cta: "Start local",
    features: ["Local CLI", "Node and Python checks", "Docker and env checks"],
    advanced: [
      "Local fix plans",
      "No dashboard required",
      "Manual upload disabled by default",
    ],
  },
  {
    name: "Pro",
    price: "Manual pilot",
    note: "Design-partner pricing by agreement",
    cta: "Join design partner beta",
    featured: true,
    features: [
      "Team dashboard",
      "Project health",
      "Top failures",
      "Project tokens",
    ],
    advanced: ["Audit logs", "Monorepo profiles", "Recent runs", "Stack tags"],
  },
  {
    name: "Enterprise",
    price: "Not offered yet",
    note: "Public enterprise motion is deferred",
    cta: "Book a demo",
    features: [
      "SSO/SAML/SCIM deferred",
      "Advanced retention later",
      "Private deployment later",
    ],
    advanced: [
      "Policy controls",
      "Priority support",
      "Security review support",
    ],
  },
];

const testimonials = [
  {
    quote:
      "DevDoctor made the hidden setup tax visible. We stopped debugging onboarding in Slack and fixed the repo configuration instead.",
    name: "Priya L.",
    role: "Platform Engineering Lead",
  },
  {
    quote:
      "I ran one command and immediately knew my Python venv, Postgres service, and env file were the blockers.",
    name: "Marco B.",
    role: "Senior Backend Engineer",
  },
  {
    quote:
      "For client projects, it gives us a repeatable handoff check before a developer even asks for help.",
    name: "Avery N.",
    role: "Agency CTO",
  },
];

const faqs = [
  {
    question: "What does DevDoctor do?",
    answer:
      "DevDoctor checks local developer environments, identifies setup blockers, explains what is broken, and produces safe fix plans.",
  },
  {
    question: "Who is DevDoctor for?",
    answer:
      "It helps individual developers diagnose a repo locally and helps platform, DevEx, and engineering teams see aggregate setup health.",
  },
  {
    question: "How does pricing work?",
    answer:
      "Starter is free for local use. Paid design-partner pilots are manual agreements after the go/no-go gate; no billing backend is wired.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "The local CLI can be used without the SaaS dashboard. Team dashboard access is positioned for controlled beta evaluation.",
  },
  {
    question: "What integrations are supported?",
    answer:
      "Provider checks cover Node, Python, Docker Compose, env files, Postgres, Redis, Git, npm, pnpm, yarn, uv, Poetry, and pip workflows.",
  },
  {
    question: "Does DevDoctor upload secrets?",
    answer:
      "No. Secrets, env values, DSNs, tokens, raw command output, and blocked sensitive evidence are not uploaded.",
  },
  {
    question: "Can the SaaS run commands on my machine?",
    answer:
      "No. There is no remote execution channel. Commands and consent-required actions stay local.",
  },
  {
    question: "What support is available?",
    answer:
      "Starter users can rely on docs and GitHub. Pro and Enterprise support options are beta-program and roadmap items.",
  },
];

export function CinematicLandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="cinematic-site relative overflow-hidden">
        <Hero />
        <ProblemStrip />
        <StickyStory />
        <ExpandableFeatures />
        <ProductShowcase />
        <UseCasePanels />
        <OutcomeBand />
        <PricingExperience />
        <Testimonials />
        <FAQExperience />
        <FinalCTA />
      </div>
    </MotionConfig>
  );
}

function Hero() {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const visualY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const visualScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const headlineY = useTransform(scrollYProgress, [0, 1], ["0%", "-10%"]);

  return (
    <motion.section
      className="cinematic-hero relative overflow-hidden"
      id="top"
      ref={heroRef}
    >
      <div className="cinematic-ambient" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, index) => (
          <span
            key={index}
            style={{
              left: `${(index * 17) % 100}%`,
              top: `${18 + ((index * 23) % 66)}%`,
              animationDelay: `${index * 0.28}s`,
            }}
          />
        ))}
      </div>
      <div className="cinematic-container cinematic-hero-grid">
        <motion.div
          className="cinematic-hero-copy"
          style={prefersReducedMotion ? undefined : { y: headlineY }}
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <StackBadge tone="accent">Local-first setup intelligence</StackBadge>
          <h1>Make every repo setup-clean.</h1>
          <p>
            DevDoctor turns broken local environments into clear diagnoses,
            consent-aware fix plans, and optional privacy-safe team insights.
          </p>
          <div className="cinematic-actions">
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
          <div className="cinematic-trust-row" aria-label="Trust badges">
            {trustBadges.map((badge) => (
              <StackBadge key={badge}>{badge}</StackBadge>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="cinematic-hero-visual"
          style={
            prefersReducedMotion
              ? undefined
              : { y: visualY, scale: visualScale }
          }
          initial={{ opacity: 0, y: 34, rotateX: 7 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ delay: 0.12, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="cinematic-device-frame">
            <InteractiveRunDemo compact />
          </div>
          <motion.div
            className="cinematic-dashboard-float"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -12, 0], rotate: [0, 1.2, 0] }
            }
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          >
            <MockDashboard compact />
          </motion.div>
          <div className="cinematic-orbit-card one">
            <MarketingIcon name="shield" />
            <span>Consent-gated fixes</span>
          </div>
          <div className="cinematic-orbit-card two">
            <MarketingIcon name="cloudOff" />
            <span>No remote execution</span>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}

function ProblemStrip() {
  return (
    <section className="cinematic-section cinematic-problem" id="problem">
      <div className="cinematic-container">
        <motion.div
          className="cinematic-section-kicker"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
        >
          <span>The onboarding tax</span>
          <h2>Local setup breaks in quiet, expensive ways.</h2>
        </motion.div>
        <div className="cinematic-pain-grid">
          {painPoints.map((point, index) => (
            <motion.article
              className="cinematic-pain-card"
              initial={{ opacity: 0, y: 22 }}
              key={point}
              transition={{ delay: index * 0.08 }}
              viewport={{ once: true, amount: 0.5 }}
              whileHover={{ y: -6, scale: 1.015 }}
              whileInView={{ opacity: 1, y: 0 }}
            >
              <span>0{index + 1}</span>
              <p>{point}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

function StickyStory() {
  const [activeStep, setActiveStep] = useState(storySteps[0]!.id);
  const active =
    storySteps.find((step) => step.id === activeStep) ?? storySteps[0]!;

  return (
    <section className="cinematic-story" id="how-it-works">
      <div className="cinematic-container cinematic-story-grid">
        <div className="cinematic-story-copy">
          <p className="marketing-eyebrow">Sticky workflow</p>
          <h2>One local loop, four product moments.</h2>
          {storySteps.map((step) => (
            <motion.button
              aria-expanded={activeStep === step.id}
              className={`cinematic-story-step ${activeStep === step.id ? "active" : ""}`}
              key={step.id}
              onClick={() => setActiveStep(step.id)}
              onViewportEnter={() => setActiveStep(step.id)}
              type="button"
              viewport={{ amount: 0.72 }}
            >
              <span>{step.label}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.copy}</p>
              </div>
            </motion.button>
          ))}
        </div>
        <div className="cinematic-story-sticky">
          <motion.div
            animate={{ rotateX: [0, 2, 0], rotateY: [0, -3, 0] }}
            className="cinematic-story-visual"
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="story-visual-inner"
                exit={{ opacity: 0, scale: 0.97, y: 18 }}
                initial={{ opacity: 0, scale: 0.97, y: 18 }}
                key={active.id}
                transition={{ duration: 0.35 }}
              >
                <span>{active.visual}</span>
                <strong>{active.metric}</strong>
                <div className={`story-pulse ${active.id}`} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <p>{active.title}</p>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function ExpandableFeatures() {
  const [activeFeature, setActiveFeature] = useState(featureCards[0]!.title);

  return (
    <section
      className="cinematic-section cinematic-feature-section"
      id="features"
    >
      <div className="cinematic-container">
        <div className="cinematic-section-kicker centered">
          <span>Interactive feature grid</span>
          <h2>Click into the product surface.</h2>
          <p>
            Each card expands with the detail a platform or DevEx buyer needs to
            believe the workflow is real.
          </p>
        </div>
        <div className="cinematic-feature-grid">
          {featureCards.map((feature) => {
            const active = activeFeature === feature.title;
            return (
              <motion.article
                className={`cinematic-feature-card ${active ? "active" : ""}`}
                key={feature.title}
                layout
                whileHover={{ y: -5 }}
              >
                <button
                  aria-expanded={active}
                  aria-label={`Expand ${feature.title}`}
                  onClick={() => setActiveFeature(active ? "" : feature.title)}
                  type="button"
                >
                  <MarketingIcon name={feature.icon} />
                  <span>{feature.stat}</span>
                </button>
                <h3>{feature.title}</h3>
                <p>{feature.copy}</p>
                <AnimatePresence initial={false}>
                  {active ? (
                    <motion.div
                      animate={{ height: "auto", opacity: 1 }}
                      className="cinematic-feature-detail"
                      exit={{ height: 0, opacity: 0 }}
                      initial={{ height: 0, opacity: 0 }}
                    >
                      <p>{feature.detail}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ProductShowcase() {
  const [activeTab, setActiveTab] =
    useState<(typeof productTabs)[number]["id"]>("cli");
  const active =
    productTabs.find((tab) => tab.id === activeTab) ?? productTabs[0];

  return (
    <section className="cinematic-section cinematic-product" id="product">
      <div className="cinematic-container">
        <div className="cinematic-showcase-shell">
          <div className="cinematic-showcase-copy">
            <p className="marketing-eyebrow">Product showcase</p>
            <h2>{active.title}</h2>
            <p>{active.copy}</p>
            <div
              className="cinematic-tab-row"
              role="tablist"
              aria-label="Product previews"
            >
              {productTabs.map((tab) => (
                <button
                  aria-controls={`cinematic-panel-${tab.id}`}
                  aria-selected={activeTab === tab.id}
                  className={activeTab === tab.id ? "active" : ""}
                  id={`cinematic-tab-${tab.id}`}
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  role="tab"
                  type="button"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              aria-labelledby={`cinematic-tab-${active.id}`}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              className="cinematic-showcase-visual"
              exit={{ opacity: 0, x: 28, filter: "blur(10px)" }}
              id={`cinematic-panel-${active.id}`}
              initial={{ opacity: 0, x: -28, filter: "blur(10px)" }}
              key={active.id}
              role="tabpanel"
              transition={{ duration: 0.36 }}
            >
              {active.id === "dashboard" ? (
                <MockDashboard />
              ) : (
                <InteractiveRunDemo compact />
              )}
              <div className="cinematic-floating-metric">
                <span>
                  {active.id === "privacy"
                    ? "0 secrets"
                    : active.id === "dashboard"
                      ? "Top failures"
                      : "Fix plan"}
                </span>
                <strong>
                  {active.id === "privacy"
                    ? "blocked"
                    : active.id === "dashboard"
                      ? "env.required"
                      : "ready"}
                </strong>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function UseCasePanels() {
  const [activeUseCase, setActiveUseCase] = useState(useCases[0]!.type);

  return (
    <section className="cinematic-section cinematic-use-cases" id="use-cases">
      <div className="cinematic-container">
        <div className="cinematic-section-kicker centered">
          <span>Who it is for</span>
          <h2>One product story for developers and teams.</h2>
        </div>
        <div className="cinematic-use-grid">
          {useCases.map((useCase) => {
            const active = activeUseCase === useCase.type;
            return (
              <motion.button
                aria-expanded={active}
                className={`cinematic-use-panel ${active ? "active" : ""}`}
                key={useCase.type}
                layout
                onClick={() => setActiveUseCase(useCase.type)}
                type="button"
              >
                <span>{useCase.type}</span>
                <strong>{useCase.headline}</strong>
                <AnimatePresence>
                  {active ? (
                    <motion.p
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      initial={{ opacity: 0, height: 0 }}
                    >
                      {useCase.detail}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function OutcomeBand() {
  const outcomes = [
    ["Minutes", "to first diagnosis"],
    ["0", "secrets uploaded by default"],
    ["1", "command for local setup health"],
    ["Team", "insight without remote execution"],
  ];

  return (
    <section className="cinematic-section cinematic-outcomes">
      <div className="cinematic-container cinematic-outcome-grid">
        {outcomes.map(([metric, label]) => (
          <motion.div
            className="cinematic-outcome-card"
            initial={{ opacity: 0, y: 18 }}
            key={label}
            viewport={{ once: true }}
            whileInView={{ opacity: 1, y: 0 }}
          >
            <strong>{metric}</strong>
            <span>{label}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function PricingExperience() {
  const [expandedPlan, setExpandedPlan] = useState("Pro");
  const [compareOpen, setCompareOpen] = useState(false);

  return (
    <section className="cinematic-section cinematic-pricing" id="pricing">
      <div className="cinematic-container">
        <div className="cinematic-section-kicker centered">
          <span>Pricing</span>
          <h2>Start local. Add the team layer when it creates leverage.</h2>
          <p>
            Pricing is beta placeholder positioning. Paid pilots require manual
            contracting and the design-partner go/no-go gate.
          </p>
        </div>
        <div className="cinematic-price-grid">
          {plans.map((plan) => {
            const expanded = expandedPlan === plan.name;
            return (
              <motion.article
                className={`cinematic-price-card ${plan.featured ? "featured" : ""}`}
                key={plan.name}
                layout
                whileHover={{ y: -8 }}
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
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  aria-expanded={expanded}
                  className="cinematic-expand-button"
                  onClick={() => setExpandedPlan(expanded ? "" : plan.name)}
                  type="button"
                >
                  What is included?
                  <span>{expanded ? "-" : "+"}</span>
                </button>
                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.div
                      animate={{ height: "auto", opacity: 1 }}
                      className="cinematic-price-detail"
                      exit={{ height: 0, opacity: 0 }}
                      initial={{ height: 0, opacity: 0 }}
                    >
                      {plan.advanced.map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                <a
                  className={`marketing-button ${plan.featured ? "primary" : "ghost"}`}
                  href={
                    plan.name === "Starter" ? "/docs#quickstart" : "#final-cta"
                  }
                >
                  {plan.cta}
                </a>
              </motion.article>
            );
          })}
        </div>
        <div className="cinematic-compare">
          <button
            aria-expanded={compareOpen}
            className="cinematic-compare-toggle"
            onClick={() => setCompareOpen((value) => !value)}
            type="button"
          >
            Compare all features
            <span>{compareOpen ? "-" : "+"}</span>
          </button>
          <AnimatePresence>
            {compareOpen ? (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="cinematic-compare-table"
                exit={{ height: 0, opacity: 0 }}
                initial={{ height: 0, opacity: 0 }}
              >
                {[
                  "Local CLI",
                  "Team dashboard",
                  "Audit logs",
                  "Roadmap SSO/OIDC",
                ].map((row) => (
                  <div key={row}>
                    <span>{row}</span>
                    <span>
                      Starter: {row === "Local CLI" ? "Yes" : "Limited"}
                    </span>
                    <span>Pro: Yes</span>
                    <span>Enterprise: Custom</span>
                  </div>
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section className="cinematic-section cinematic-testimonials">
      <div className="cinematic-container">
        <div className="cinematic-section-kicker centered">
          <span>Social proof</span>
          <h2>Built for teams that feel the setup pain every week.</h2>
        </div>
        <div className="cinematic-testimonial-track">
          {testimonials.map((testimonial) => (
            <motion.article
              className="cinematic-testimonial"
              key={testimonial.name}
              whileHover={{ scale: 1.02, rotate: 0 }}
            >
              <p>"{testimonial.quote}"</p>
              <strong>{testimonial.name}</strong>
              <span>{testimonial.role}</span>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQExperience() {
  const [openQuestion, setOpenQuestion] = useState(faqs[0]!.question);

  return (
    <section className="cinematic-section cinematic-faq" id="faq">
      <div className="cinematic-container cinematic-faq-grid">
        <div>
          <p className="marketing-eyebrow">FAQ</p>
          <h2>Questions before a team tries DevDoctor.</h2>
          <p>
            Straight answers about local-first checks, pricing, integrations,
            privacy, security, and support.
          </p>
        </div>
        <div className="faq-list">
          {faqs.map((faq) => {
            const open = openQuestion === faq.question;
            const id = `faq-${slugify(faq.question)}`;
            return (
              <div
                className={`faq-item cinematic-faq-item ${open ? "active" : ""}`}
                key={faq.question}
              >
                <button
                  aria-controls={id}
                  aria-expanded={open}
                  onClick={() => setOpenQuestion(open ? "" : faq.question)}
                  type="button"
                >
                  <span>{faq.question}</span>
                  <motion.span
                    animate={{ rotate: open ? 45 : 0 }}
                    aria-hidden="true"
                  >
                    +
                  </motion.span>
                </button>
                <div className="faq-answer" hidden={!open} id={id}>
                  <motion.p
                    animate={{ opacity: 1, y: 0 }}
                    initial={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    {faq.answer}
                  </motion.p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="cinematic-section cinematic-final" id="final-cta">
      <div className="cinematic-container">
        <motion.div
          className="cinematic-final-card"
          initial={{ opacity: 0, scale: 0.96 }}
          viewport={{ once: true, amount: 0.4 }}
          whileInView={{ opacity: 1, scale: 1 }}
        >
          <p className="marketing-eyebrow">Ready for the next clone</p>
          <h2>Make your next repo clone boring.</h2>
          <p>
            Give developers one command to diagnose setup issues, and give teams
            a privacy-first view of what keeps breaking.
          </p>
          <div className="cinematic-actions">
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
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
