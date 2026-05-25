"use client";

import { useState } from "react";
import type { DocsNavSection } from "@/lib/docs/docs-manifest";

interface DocsMobileNavProps {
  currentSlug?: string;
  nav: DocsNavSection[];
}

export function DocsMobileNav({ currentSlug, nav }: DocsMobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="docs-mobile-nav">
      <button
        aria-controls="docs-mobile-menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {open ? "Close docs menu" : "Docs menu"}
      </button>
      <div className={open ? "open" : ""} id="docs-mobile-menu">
        {nav.map((section) => (
          <section aria-labelledby={`mobile-${section.id}`} key={section.id}>
            <h2 id={`mobile-${section.id}`}>{section.title}</h2>
            {section.entries.map((entry) => (
              <a
                aria-current={entry.slug === currentSlug ? "page" : undefined}
                href={`/docs/${entry.slug}`}
                key={entry.slug}
                onClick={() => setOpen(false)}
              >
                {entry.title}
              </a>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
