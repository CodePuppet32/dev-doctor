import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsLayout } from "@/components/docs/DocsLayout";
import { MarkdownContent } from "@/components/docs/MarkdownContent";
import {
  getDocBySlug,
  getDocsHref,
  getDocsStaticParams,
} from "@/lib/docs/docs";

interface DocsRouteParams {
  slug: string[];
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getDocsStaticParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<DocsRouteParams>;
}): Promise<Metadata> {
  const { slug: slugParts } = await params;
  const slug = slugParts.join("/");
  const doc = getDocBySlug(slug);
  if (!doc) {
    return {
      title: "Docs page not found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const href = getDocsHref(doc.entry.slug);
  return {
    title: doc.title,
    description: doc.description,
    alternates: {
      canonical: href,
    },
    openGraph: {
      title: `${doc.title} | DevDoctor Docs`,
      description: doc.description,
      url: href,
      type: "article",
    },
  };
}

export default async function DocsSlugPage({
  params,
}: {
  params: Promise<DocsRouteParams>;
}) {
  const { slug: slugParts } = await params;
  const slug = slugParts.join("/");
  const doc = getDocBySlug(slug);
  if (!doc) {
    notFound();
  }

  return (
    <DocsLayout
      currentDoc={doc}
      currentSlug={doc.entry.slug}
      headings={doc.headings}
    >
      <div className="docs-page-kicker">
        {doc.entry.badges?.map((badge) => (
          <span key={badge}>{badge}</span>
        ))}
      </div>
      <MarkdownContent blocks={doc.blocks} sourcePath={doc.sourcePath} />
    </DocsLayout>
  );
}
