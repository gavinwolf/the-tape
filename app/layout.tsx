import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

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
      <body>{children}</body>
    </html>
  );
}
