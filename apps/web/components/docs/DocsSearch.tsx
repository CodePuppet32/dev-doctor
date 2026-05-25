"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DocsSearchIndexItem } from "@/lib/docs/docs";

interface DocsSearchProps {
  index: DocsSearchIndexItem[];
  variant?: "compact" | "hero";
}

interface SearchResult extends DocsSearchIndexItem {
  excerpt: string;
  score: number;
}

export function DocsSearch({ index, variant = "compact" }: DocsSearchProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(
    () => searchDocs(index, query).slice(0, variant === "hero" ? 8 : 5),
    [index, query, variant],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const hasQuery = query.trim().length > 0;

  return (
    <div className={`docs-search ${variant}`}>
      <label className="docs-search-label" htmlFor={`docs-search-${variant}`}>
        Search DevDoctor docs
      </label>
      <div className="docs-search-box">
        <input
          aria-controls={`docs-search-results-${variant}`}
          autoComplete="off"
          id={`docs-search-${variant}`}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search DevDoctor docs..."
          ref={inputRef}
          type="search"
          value={query}
        />
        <kbd>/</kbd>
      </div>
      <div
        aria-live="polite"
        className="docs-search-results"
        id={`docs-search-results-${variant}`}
      >
        {!hasQuery ? (
          variant === "hero" ? (
            <p>
              Search CLI commands, config keys, privacy boundaries, and
              runbooks.
            </p>
          ) : null
        ) : results.length === 0 ? (
          <p>No docs matched "{query}".</p>
        ) : (
          results.map((result) => (
            <a href={result.href} key={result.slug}>
              <span>{result.section}</span>
              <strong>{highlight(result.title, query)}</strong>
              <p>{highlight(result.excerpt, query)}</p>
            </a>
          ))
        )}
      </div>
    </div>
  );
}

function searchDocs(
  index: DocsSearchIndexItem[],
  rawQuery: string,
): SearchResult[] {
  const terms = rawQuery
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (terms.length === 0) {
    return [];
  }

  return index
    .map((item) => {
      const phrase = rawQuery.toLowerCase().trim();
      const haystack = [
        item.title,
        item.description,
        item.section,
        item.headings.join(" "),
        item.body,
      ]
        .join(" ")
        .toLowerCase();
      if (!terms.every((term) => haystack.includes(term))) {
        return null;
      }
      const titleScore = terms.filter((term) =>
        item.title.toLowerCase().includes(term),
      ).length;
      const headingScore = terms.filter((term) =>
        item.headings.join(" ").toLowerCase().includes(term),
      ).length;
      const phraseScore = phrase && haystack.includes(phrase) ? 12 : 0;
      return {
        ...item,
        excerpt: buildExcerpt(`${item.description} ${item.body}`, terms),
        score: phraseScore + titleScore * 8 + headingScore * 4 + terms.length,
      };
    })
    .filter((item): item is SearchResult => item !== null)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

function buildExcerpt(text: string, terms: string[]): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  const lower = normalized.toLowerCase();
  const firstMatch = terms
    .map((term) => lower.indexOf(term))
    .filter((index) => index >= 0)
    .sort((a, b) => a - b)[0];
  const start = Math.max(0, (firstMatch ?? 0) - 72);
  const excerpt = normalized.slice(start, start + 180);
  return `${start > 0 ? "... " : ""}${excerpt}${start + 180 < normalized.length ? " ..." : ""}`;
}

function highlight(text: string, query: string) {
  const term = query.trim().split(/\s+/).find(Boolean);
  if (!term) {
    return text;
  }
  const index = text.toLowerCase().indexOf(term.toLowerCase());
  if (index === -1) {
    return text;
  }
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + term.length)}</mark>
      {text.slice(index + term.length)}
    </>
  );
}
