"use client";

import { useState } from "react";

const navItems = [
  { href: "/#product", label: "Product" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#use-cases", label: "Use cases" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function MarketingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="marketing-nav-wrap">
      <nav className="marketing-nav" aria-label="Primary">
        <a className="marketing-logo" href="/" onClick={() => setOpen(false)}>
          <span aria-hidden="true">D</span>
          DevDoctor
        </a>
        <button
          aria-controls="marketing-menu"
          aria-expanded={open}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          className="marketing-menu-button"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
        <div
          className={`marketing-nav-links ${open ? "open" : ""}`}
          id="marketing-menu"
        >
          {navItems.map((item) => (
            <a href={item.href} key={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
          <div className="marketing-nav-actions">
            <a className="marketing-button ghost" href="/demo">
              View demo
            </a>
            <a className="marketing-button primary" href="/docs#quickstart">
              Try local CLI
            </a>
          </div>
        </div>
      </nav>
    </header>
  );
}
