import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  docsManifest,
  docsSections,
  getDocsBySlug,
  getDocsHref,
  getDocsNavigation,
  getDocsSection,
  type DocsManifestEntry,
  type DocsNavSection,
} from "@/lib/docs/docs-manifest";
import {
  parseMarkdown,
  stripInlineMarkdown,
  type MarkdownBlock,
  type MarkdownHeading,
} from "@/lib/docs/markdown";

export interface LoadedDoc {
  blocks: MarkdownBlock[];
  description: string;
  entry: DocsManifestEntry;
  headings: MarkdownHeading[];
  plainText: string;
  sourcePath: string;
  title: string;
}

export interface DocsSearchIndexItem {
  body: string;
  description: string;
  headings: string[];
  href: string;
  section: string;
  slug: string;
  title: string;
}

export interface DocsPagerLink {
  href: string;
  label: string;
}

const docCache = new Map<string, LoadedDoc>();

export function getAllDocs(): LoadedDoc[] {
  return docsManifest.map((entry) => loadDoc(entry));
}

export function getDocBySlug(slug: string): LoadedDoc | null {
  const entry = getDocsBySlug(slug);
  return entry ? loadDoc(entry) : null;
}

export function getDocsStaticParams(): { slug: string[] }[] {
  return docsManifest.map((entry) => ({ slug: entry.slug.split("/") }));
}

export function getDocsNav(): DocsNavSection[] {
  return getDocsNavigation();
}

export function getDocsSearchIndex(): DocsSearchIndexItem[] {
  return getAllDocs().map((doc) => ({
    body: doc.plainText.slice(0, 18000),
    description: doc.description,
    headings: doc.headings
      .filter((heading) => heading.depth > 1 && heading.depth <= 3)
      .map((heading) => heading.text),
    href: getDocsHref(doc.entry.slug),
    section: getDocsSection(doc.entry.section)?.title ?? doc.entry.section,
    slug: doc.entry.slug,
    title: doc.title,
  }));
}

export function getDocsPager(slug: string): {
  next: DocsPagerLink | null;
  previous: DocsPagerLink | null;
} {
  const index = docsManifest.findIndex((entry) => entry.slug === slug);
  const previousEntry = index > 0 ? docsManifest[index - 1] : undefined;
  const nextEntry = index >= 0 ? docsManifest[index + 1] : undefined;
  return {
    previous: previousEntry
      ? { href: getDocsHref(previousEntry.slug), label: previousEntry.title }
      : null,
    next: nextEntry
      ? { href: getDocsHref(nextEntry.slug), label: nextEntry.title }
      : null,
  };
}

export function getDocsEditUrl(sourcePath: string): string {
  return `https://github.com/CodePuppet32/dev-doctor/edit/main/${sourcePath}`;
}

export function getDocsIssueUrl(sourcePath: string): string {
  const title = encodeURIComponent(`Docs feedback: ${sourcePath}`);
  return `https://github.com/CodePuppet32/dev-doctor/issues/new/choose?title=${title}`;
}

export function getRepoRoot(): string {
  let current = process.cwd();
  for (let depth = 0; depth < 6; depth += 1) {
    if (existsSync(path.join(current, "docs", "public-docs.json"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return path.resolve(process.cwd(), "../..");
}

function loadDoc(entry: DocsManifestEntry): LoadedDoc {
  const cached = docCache.get(entry.slug);
  if (cached) {
    return cached;
  }

  const sourcePath = entry.source;
  const absolutePath = path.join(getRepoRoot(), sourcePath);
  const raw = readFileSync(absolutePath, "utf8");
  const parsed = parseMarkdown(raw, sourcePath);
  const title = parsed.frontmatter.title ?? parsed.title ?? entry.title;
  const description =
    parsed.frontmatter.description ??
    entry.description ??
    inferDescription(parsed.blocks);
  const loaded: LoadedDoc = {
    blocks: parsed.blocks,
    description,
    entry,
    headings: parsed.headings,
    plainText: parsed.plainText,
    sourcePath,
    title,
  };
  docCache.set(entry.slug, loaded);
  return loaded;
}

function inferDescription(blocks: MarkdownBlock[]): string {
  const paragraph = blocks.find((block) => block.type === "paragraph");
  if (paragraph?.type === "paragraph") {
    return stripInlineMarkdown(paragraph.text).slice(0, 180);
  }
  return "DevDoctor documentation for local-first developer environment health.";
}

export { docsManifest, docsSections, getDocsHref };
