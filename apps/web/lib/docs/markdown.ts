import path from "node:path";
import {
  getDocsBySourcePath,
  normalizeSourcePath,
} from "@/lib/docs/docs-manifest";

export type CalloutKind =
  | "beta"
  | "note"
  | "privacy"
  | "security"
  | "tip"
  | "warning";

export interface MarkdownHeading {
  depth: number;
  id: string;
  text: string;
}

export type MarkdownBlock =
  | {
      type: "blockquote";
      content: string;
      kind: CalloutKind;
      title?: string;
    }
  | { type: "code"; code: string; language: string }
  | { type: "heading"; depth: number; id: string; text: string }
  | { type: "hr" }
  | { type: "image"; alt: string; src: string | null }
  | { type: "list"; items: string[]; ordered: boolean }
  | { type: "paragraph"; text: string }
  | { type: "table"; headers: string[]; rows: string[][] };

export interface ParsedMarkdown {
  blocks: MarkdownBlock[];
  frontmatter: Record<string, string>;
  headings: MarkdownHeading[];
  plainText: string;
  title?: string;
}

export type InlineToken =
  | { type: "bold"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; external: boolean; href: string; text: string }
  | { type: "text"; text: string };

export function parseMarkdown(
  raw: string,
  sourcePath = "docs/index.md",
): ParsedMarkdown {
  const { body, frontmatter } = stripFrontmatter(raw);
  const lines = body.replaceAll("\r\n", "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  const headings: MarkdownHeading[] = [];
  const headingIds = new Map<string, number>();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const codeFence = trimmed.match(/^(```|~~~)\s*([A-Za-z0-9_-]+)?\s*$/);
    if (codeFence) {
      const fence = codeFence[1] ?? "```";
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length) {
        const codeLine = lines[index] ?? "";
        if (codeLine.trim() === fence) {
          index += 1;
          break;
        }
        codeLines.push(codeLine);
        index += 1;
      }
      blocks.push({
        type: "code",
        code: codeLines.join("\n"),
        language: codeFence[2] ?? "",
      });
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      const depth = heading[1]?.length ?? 1;
      const text = stripInlineMarkdown(heading[2] ?? "");
      const id = uniqueHeadingId(text, headingIds);
      headings.push({ depth, id, text });
      blocks.push({ type: "heading", depth, id, text });
      index += 1;
      continue;
    }

    if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }

    const image = trimmed.match(/^!\[([^\]]*)]\(([^)]+)\)$/);
    if (image) {
      blocks.push({
        type: "image",
        alt: image[1] ?? "",
        src: transformMarkdownLink(image[2] ?? "", sourcePath),
      });
      index += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (
        index < lines.length &&
        (lines[index] ?? "").trim().startsWith(">")
      ) {
        quoteLines.push((lines[index] ?? "").trim().replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(toCallout(quoteLines));
      continue;
    }

    if (isTableStart(lines, index)) {
      const headers = parseTableRow(lines[index] ?? "");
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && isTableRow(lines[index] ?? "")) {
        rows.push(parseTableRow(lines[index] ?? ""));
        index += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const listMatch = trimmed.match(/^(\d+\.|[-*+])\s+(.+)$/);
    if (listMatch) {
      const ordered = /\d+\./.test(listMatch[1] ?? "");
      const items: string[] = [];
      while (index < lines.length) {
        const next = (lines[index] ?? "").trim();
        const nextMatch = next.match(/^(\d+\.|[-*+])\s+(.+)$/);
        if (!nextMatch || /\d+\./.test(nextMatch[1] ?? "") !== ordered) {
          break;
        }
        items.push(nextMatch[2] ?? "");
        index += 1;
      }
      blocks.push({ type: "list", items, ordered });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length && !isBlockStart(lines, index)) {
      const value = (lines[index] ?? "").trim();
      if (!value) {
        break;
      }
      paragraphLines.push(value);
      index += 1;
    }
    blocks.push({ type: "paragraph", text: paragraphLines.join(" ") });
  }

  const title = headings.find((heading) => heading.depth === 1)?.text;
  const plainText = blocks.map(blockToPlainText).join("\n").trim();

  return { blocks, frontmatter, headings, plainText, title };
}

export function tokenizeInline(
  text: string,
  sourcePath: string,
): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(`([^`]+)`)|(\*\*([^*]+)\*\*)|(\[([^\]]+)]\(([^)]+)\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    if (match.index === undefined) {
      continue;
    }
    if (match.index > lastIndex) {
      tokens.push({ type: "text", text: text.slice(lastIndex, match.index) });
    }
    if (match[2]) {
      tokens.push({ type: "code", text: match[2] });
    } else if (match[4]) {
      tokens.push({ type: "bold", text: match[4] });
    } else if (match[6] && match[7]) {
      const href = transformMarkdownLink(match[7], sourcePath);
      if (href) {
        tokens.push({
          type: "link",
          external: isExternalHref(href),
          href,
          text: match[6],
        });
      } else {
        tokens.push({ type: "text", text: match[6] });
      }
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: "text", text: text.slice(lastIndex) });
  }

  return tokens;
}

export function transformMarkdownLink(
  rawHref: string,
  sourcePath: string,
): string | null {
  const href = extractHref(rawHref);
  if (!href || href.startsWith("#")) {
    return href;
  }
  if (isExternalHref(href) || href.startsWith("/")) {
    return href;
  }

  const [targetWithoutHash, hash] = href.split("#", 2);
  const target = targetWithoutHash ?? "";
  if (!target.endsWith(".md")) {
    return href;
  }

  const normalizedSource = normalizeSourcePath(sourcePath);
  const resolved = normalizeSourcePath(
    target.startsWith("docs/")
      ? target
      : path.posix.normalize(
          path.posix.join(path.posix.dirname(normalizedSource), target),
        ),
  );
  const publicEntry = getDocsBySourcePath(resolved);
  if (!publicEntry) {
    return null;
  }

  return `/docs/${publicEntry.slug}${hash ? `#${hash}` : ""}`;
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[_*#]/g, "")
    .trim();
}

export function slugifyHeading(text: string): string {
  const slug = stripInlineMarkdown(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return slug || "section";
}

function stripFrontmatter(raw: string): {
  body: string;
  frontmatter: Record<string, string>;
} {
  if (!raw.startsWith("---")) {
    return { body: raw, frontmatter: {} };
  }
  const normalized = raw.replaceAll("\r\n", "\n");
  const end = normalized.indexOf("\n---", 3);
  if (end === -1) {
    return { body: raw, frontmatter: {} };
  }
  const frontmatterText = normalized.slice(3, end).trim();
  const frontmatter: Record<string, string> = {};
  for (const line of frontmatterText.split("\n")) {
    const [key, ...rest] = line.split(":");
    if (key && rest.length > 0) {
      frontmatter[key.trim()] = rest
        .join(":")
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return { body: normalized.slice(end + 4), frontmatter };
}

function isBlockStart(lines: string[], index: number): boolean {
  const trimmed = (lines[index] ?? "").trim();
  if (!trimmed) {
    return false;
  }
  return (
    /^(```|~~~)/.test(trimmed) ||
    /^#{1,6}\s+/.test(trimmed) ||
    /^(?:---+|\*\*\*+|___+)$/.test(trimmed) ||
    trimmed.startsWith(">") ||
    /^(\d+\.|[-*+])\s+/.test(trimmed) ||
    isTableStart(lines, index) ||
    /^!\[[^\]]*]\([^)]+\)$/.test(trimmed)
  );
}

function isTableStart(lines: string[], index: number): boolean {
  return (
    isTableRow(lines[index] ?? "") && isTableDivider(lines[index + 1] ?? "")
  );
}

function isTableDivider(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function isTableRow(line: string): boolean {
  return line.includes("|") && !line.trim().startsWith("```");
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function toCallout(lines: string[]): MarkdownBlock {
  const content = lines.join("\n").trim();
  const callout = content.match(
    /^(Note|Warning|Privacy|Beta limitation|Beta|Security|Tip):\s*([\s\S]*)$/i,
  );
  if (!callout) {
    return { type: "blockquote", content, kind: "note" };
  }

  const label = (callout[1] ?? "Note").toLowerCase();
  return {
    type: "blockquote",
    content: (callout[2] ?? "").trim(),
    kind: toCalloutKind(label),
    title: toCalloutTitle(label),
  };
}

function toCalloutKind(label: string): CalloutKind {
  if (label.startsWith("beta")) {
    return "beta";
  }
  if (label === "privacy") {
    return "privacy";
  }
  if (label === "security") {
    return "security";
  }
  if (label === "tip") {
    return "tip";
  }
  if (label === "warning") {
    return "warning";
  }
  return "note";
}

function toCalloutTitle(label: string): string {
  if (label === "beta limitation") {
    return "Beta Limitation";
  }
  return `${label.slice(0, 1).toUpperCase()}${label.slice(1)}`;
}

function uniqueHeadingId(text: string, ids: Map<string, number>): string {
  const base = slugifyHeading(text);
  const count = ids.get(base) ?? 0;
  ids.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function blockToPlainText(block: MarkdownBlock): string {
  switch (block.type) {
    case "blockquote":
      return block.content;
    case "code":
      return block.code;
    case "heading":
      return block.text;
    case "image":
      return block.alt;
    case "list":
      return block.items.join(" ");
    case "paragraph":
      return stripInlineMarkdown(block.text);
    case "table":
      return [
        block.headers.join(" "),
        ...block.rows.map((row) => row.join(" ")),
      ].join(" ");
    case "hr":
      return "";
  }
}

function extractHref(rawHref: string): string {
  const trimmed = rawHref.trim();
  if (trimmed.startsWith("<")) {
    const end = trimmed.indexOf(">");
    return end === -1 ? trimmed.slice(1) : trimmed.slice(1, end);
  }
  return trimmed.split(/\s+/)[0] ?? "";
}

function isExternalHref(href: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(href);
}
