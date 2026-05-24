import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DevDoctor",
  description: "Local-first developer environment health for pilot teams",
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
