import manifestData from "../../../../docs/public-docs.json";

export type DocsBadge =
  | "Admin"
  | "Advanced"
  | "Beta"
  | "Developer"
  | "Local-first"
  | "Operator"
  | "Platform"
  | "Privacy"
  | "Reference"
  | "Security";

export interface DocsSection {
  id: string;
  title: string;
  description: string;
  order: number;
}

export interface DocsManifestEntry {
  title: string;
  slug: string;
  source: string;
  section: string;
  order: number;
  description: string;
  public: boolean;
  badges?: DocsBadge[];
}

export interface DocsNavSection extends DocsSection {
  entries: DocsManifestEntry[];
}

interface DocsManifestFile {
  sections: DocsSection[];
  docs: DocsManifestEntry[];
}

const manifest = manifestData as DocsManifestFile;

export const docsSections = [...manifest.sections].sort(
  (a, b) => a.order - b.order || a.title.localeCompare(b.title),
);

export const docsManifest = manifest.docs
  .filter((entry) => entry.public)
  .map((entry) => ({
    ...entry,
    source: normalizeSourcePath(entry.source),
    slug: normalizeSlug(entry.slug),
  }))
  .sort(
    (a, b) =>
      getSectionOrder(a.section) - getSectionOrder(b.section) ||
      a.order - b.order ||
      a.title.localeCompare(b.title),
  );

const docsBySlug = new Map(docsManifest.map((entry) => [entry.slug, entry]));
const docsBySource = new Map(
  docsManifest.map((entry) => [normalizeSourcePath(entry.source), entry]),
);

export function getDocsBySlug(slug: string): DocsManifestEntry | undefined {
  return docsBySlug.get(normalizeSlug(slug));
}

export function getDocsBySourcePath(
  sourcePath: string,
): DocsManifestEntry | undefined {
  return docsBySource.get(normalizeSourcePath(sourcePath));
}

export function getDocsSection(sectionId: string): DocsSection | undefined {
  return docsSections.find((section) => section.id === sectionId);
}

export function getDocsNavigation(): DocsNavSection[] {
  return docsSections
    .map((section) => ({
      ...section,
      entries: docsManifest.filter((entry) => entry.section === section.id),
    }))
    .filter((section) => section.entries.length > 0);
}

export function getDocsHref(slug: string): string {
  return `/docs/${normalizeSlug(slug)}`;
}

export function normalizeSourcePath(sourcePath: string): string {
  return sourcePath.replaceAll("\\", "/").replace(/^\.?\//, "");
}

export function normalizeSlug(slug: string): string {
  return slug.replace(/^\/+|\/+$/g, "");
}

function getSectionOrder(sectionId: string): number {
  return getDocsSection(sectionId)?.order ?? Number.MAX_SAFE_INTEGER;
}
