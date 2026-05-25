"use client";

import { useEffect, useState } from "react";
import type { MarkdownHeading } from "@/lib/docs/markdown";

interface DocsTocProps {
  headings: MarkdownHeading[];
}

export function DocsToc({ headings }: DocsTocProps) {
  const items = headings.filter(
    (heading) => heading.depth > 1 && heading.depth <= 3,
  );
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (visible?.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-100px 0px -70% 0px", threshold: [0, 1] },
    );

    for (const item of items) {
      const element = document.getElementById(item.id);
      if (element) {
        observer.observe(element);
      }
    }

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="On this page" className="docs-toc">
      <p>On this page</p>
      {items.map((heading) => (
        <a
          className={`${heading.depth === 3 ? "nested" : ""} ${
            activeId === heading.id ? "active" : ""
          }`}
          href={`#${heading.id}`}
          key={heading.id}
        >
          {heading.text}
        </a>
      ))}
    </nav>
  );
}
