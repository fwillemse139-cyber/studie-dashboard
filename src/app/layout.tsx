import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-serif-4";
import "katex/dist/katex.min.css";
import "./globals.css";
import { themeInitScript } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: { default: "Study dashboard", template: "%s · Study dashboard" },
  description: "Your Notion notes turned into a guided study environment with study guides, practice tests and flashcards.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
