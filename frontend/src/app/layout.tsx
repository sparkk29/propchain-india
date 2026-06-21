import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PropChain India — Property Parallel Trust Layer",
  description:
    "Blockchain-based property management for India. Parallel trust layer over government land registry.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
