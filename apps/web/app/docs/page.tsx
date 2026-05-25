import type { Metadata } from "next";
import { DocsHome } from "@/components/docs/DocsHome";

export const metadata: Metadata = {
  title: "DevDoctor Docs",
  description:
    "Documentation for DevDoctor, the local-first developer environment health tool with optional privacy-first team upload.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "DevDoctor Docs",
    description:
      "Local-first developer environment health docs for developers, admins, platform engineers, operators, and security reviewers.",
    url: "/docs",
  },
};

export default function DocsPage() {
  return <DocsHome />;
}
