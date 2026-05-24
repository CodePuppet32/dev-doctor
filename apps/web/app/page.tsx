import type { Metadata } from "next";
import { CinematicLandingPage } from "@/components/marketing/CinematicLandingPage";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNav } from "@/components/marketing/MarketingNav";

export const metadata: Metadata = {
  title: "DevDoctor - Local-first developer environment health",
  description:
    "DevDoctor helps developers diagnose local setup issues and gives teams privacy-first setup health insights across Node, Python, Docker, env files, Postgres, Redis, and Git.",
  openGraph: {
    title: "DevDoctor - Local-first developer environment health",
    description:
      "Make every repo setup-clean with local setup checks, safe fix plans, and optional sanitized team dashboards.",
    type: "website",
    images: [
      {
        url: "/og-devdoctor.svg",
        width: 1200,
        height: 630,
        alt: "DevDoctor setup health dashboard preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DevDoctor - Local-first developer environment health",
    description:
      "Local-first setup diagnosis and privacy-first team setup health for developer environments.",
    images: ["/og-devdoctor.svg"],
  },
};

export default function MarketingPage() {
  return (
    <main className="marketing-page">
      <MarketingNav />
      <CinematicLandingPage />
      <MarketingFooter />
    </main>
  );
}
