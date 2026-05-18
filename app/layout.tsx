import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Tape · A daily ledger of the world's prices",
  description:
    "Newspaper-style markets digest delivered every weekday at 5am Eastern. Equities, rates, FX, commodities, crypto, earnings, and unusual options — set in real typography, with no chatter.",
  openGraph: {
    title: "The Tape",
    description: "Markets, set in newspaper type. 5am Eastern, every weekday.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&family=JetBrains+Mono:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
