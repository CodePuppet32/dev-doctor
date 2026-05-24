import { MarketingIcon } from "./MarketingIcon";

const columns = [
  {
    title: "Product",
    links: [
      { label: "CLI", href: "/docs#cli" },
      { label: "Dashboard", href: "/demo#dashboard-demo" },
      { label: "Providers", href: "/docs#providers" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Security", href: "/docs#security" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Docs", href: "/docs" },
      { label: "Quickstart", href: "/docs#quickstart" },
      { label: "Privacy", href: "/docs#privacy" },
      { label: "Changelog", href: "/docs#changelog" },
      {
        label: "GitHub",
        href: "https://github.com/CodePuppet32/dev-doctor",
      },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/docs#about" },
      { label: "Contact", href: "/docs#contact" },
      { label: "Beta", href: "/docs#beta" },
      { label: "Roadmap", href: "/docs#roadmap" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/docs#privacy" },
      { label: "Terms", href: "/docs#terms" },
      { label: "Security", href: "/docs#security" },
    ],
  },
];

const social = [
  { label: "GitHub", href: "https://github.com/CodePuppet32/dev-doctor" },
  { label: "X", href: "/docs#community" },
  { label: "LinkedIn", href: "/docs#community" },
  { label: "Discord", href: "/docs#community" },
];

export function MarketingFooter() {
  return (
    <footer className="marketing-footer">
      <div className="marketing-container footer-grid">
        <div className="footer-brand">
          <a className="marketing-logo" href="/">
            <span aria-hidden="true">D</span>
            DevDoctor
          </a>
          <p>
            Local-first developer environment health with optional sanitized
            team visibility.
          </p>
          <div className="footer-social" aria-label="Social links">
            {social.map((item) => (
              <a aria-label={item.label} href={item.href} key={item.label}>
                <MarketingIcon
                  name={item.label === "GitHub" ? "git" : "users"}
                />
              </a>
            ))}
          </div>
        </div>
        {columns.map((column) => (
          <div className="footer-column" key={column.title}>
            <h3>{column.title}</h3>
            {column.links.map((link) => (
              <a href={link.href} key={link.label}>
                {link.label}
              </a>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}
