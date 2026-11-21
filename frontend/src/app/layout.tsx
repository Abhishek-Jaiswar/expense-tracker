import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";

import { Providers } from "@/components/providers";

import "./globals.css";

// next/font downloads the font at BUILD time and self-hosts it: no request to
// Google from the user's browser, and no layout shift while it loads.
const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Ledger", template: "%s | Ledger" },
  description: "Track where your money goes, month by month.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
