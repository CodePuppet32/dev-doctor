import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://devdoctor.dev",
  ),
  title: {
    default: "DevDoctor - Local-first developer environment health",
    template: "%s | DevDoctor",
  },
  description:
    "DevDoctor helps developers diagnose local setup issues and gives teams privacy-first setup health insights across Node, Python, Docker, env files, Postgres, Redis, and Git.",
  openGraph: {
    title: "DevDoctor - Local-first developer environment health",
    description:
      "Diagnose local setup issues and give teams privacy-first setup health insights without remote execution.",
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
      "Local-first developer environment health for Node, Python, Docker, env files, Postgres, Redis, and Git.",
    images: ["/og-devdoctor.svg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
