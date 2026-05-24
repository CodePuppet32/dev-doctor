import { GradientCard } from "./GradientCard";
import { SectionHeader } from "./SectionHeader";

const testimonials = [
  {
    initials: "PL",
    name: "Priya L.",
    role: "Platform Engineering Lead",
    company: "Fictional Cloud Studio",
    quote:
      "DevDoctor showed us the same three setup failures were blocking every new hire. We fixed the repo config instead of answering the same Slack thread again.",
  },
  {
    initials: "MB",
    name: "Marco B.",
    role: "Senior Backend Engineer",
    company: "Example Systems",
    quote:
      "I cloned a Python service, ran one command, and immediately knew my venv, Postgres, and env file were the problem.",
  },
  {
    initials: "AN",
    name: "Avery N.",
    role: "Agency CTO",
    company: "Northstar Digital Labs",
    quote:
      "For client projects, DevDoctor gives us a repeatable handoff check before a developer even asks for help.",
  },
];

export function TestimonialsSection() {
  return (
    <section className="marketing-section">
      <div className="marketing-container">
        <SectionHeader
          body="Representative beta-style feedback from the people who feel setup pain first."
          eyebrow="Social proof"
          title="Built for the daily reality of onboarding and repo handoff."
        />
        <div className="testimonial-grid">
          {testimonials.map((testimonial) => (
            <GradientCard
              className="testimonial-card reveal-up"
              key={testimonial.name}
            >
              <p>"{testimonial.quote}"</p>
              <div className="testimonial-person">
                <span aria-hidden="true">{testimonial.initials}</span>
                <div>
                  <strong>{testimonial.name}</strong>
                  <small>
                    {testimonial.role}, {testimonial.company}
                  </small>
                </div>
              </div>
            </GradientCard>
          ))}
        </div>
      </div>
    </section>
  );
}
