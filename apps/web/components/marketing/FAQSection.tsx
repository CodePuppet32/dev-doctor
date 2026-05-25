"use client";

import { useState } from "react";
import { SectionHeader } from "./SectionHeader";

const faqs = [
  {
    question: "Does DevDoctor work without the SaaS dashboard?",
    answer:
      "Yes. The CLI is local-first, so developers can run checks and review local fix plans without signing in.",
  },
  {
    question: "Does DevDoctor upload secrets?",
    answer:
      "No. Env values, DSNs, tokens, raw output, and blocked sensitive evidence are not uploaded.",
  },
  {
    question: "Can the SaaS run commands on my machine?",
    answer:
      "No. There is no remote execution channel. Commands run locally and consent-required actions stay on the developer machine.",
  },
  {
    question: "What stacks are supported?",
    answer:
      "DevDoctor supports Node, Python, Docker Compose, env files, Postgres, Redis, Git, and more through providers.",
  },
  {
    question: "Can it fix problems automatically?",
    answer:
      "Only safe non-destructive fixes can be automated. Installs, service starts, and migrations require consent or remain manual.",
  },
  {
    question: "Is this for individual developers or teams?",
    answer:
      "Both. The CLI helps individual developers diagnose setup issues, while the dashboard helps teams see aggregate setup health.",
  },
  {
    question: "Does it support monorepos?",
    answer:
      "Yes. Profiles let teams run checks for mixed services and packages across Node and Python repos.",
  },
  {
    question: "Is it production-ready?",
    answer:
      "DevDoctor is positioned for controlled beta use. Paid design partners require smoke, retention/RLS, alerting, and release verification proof; public self-serve is not launched.",
  },
];

export function FAQSection() {
  const [openQuestion, setOpenQuestion] = useState(faqs[0]?.question ?? "");

  return (
    <section className="marketing-section section-band" id="faq">
      <div className="marketing-container faq-container">
        <SectionHeader
          body="Straight answers about the CLI, dashboard, privacy boundary, and beta maturity."
          eyebrow="FAQ"
          title="Common questions before a team tries DevDoctor."
        />
        <div className="faq-list">
          {faqs.map((faq) => {
            const open = openQuestion === faq.question;
            return (
              <div className="faq-item" key={faq.question}>
                <button
                  aria-controls={`faq-${slugify(faq.question)}`}
                  aria-expanded={open}
                  onClick={() => setOpenQuestion(open ? "" : faq.question)}
                  type="button"
                >
                  <span>{faq.question}</span>
                  <span aria-hidden="true">{open ? "-" : "+"}</span>
                </button>
                <div
                  className="faq-answer"
                  hidden={!open}
                  id={`faq-${slugify(faq.question)}`}
                >
                  <p>{faq.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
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
