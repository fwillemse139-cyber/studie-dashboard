import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-serif-4";
import "./globals.css";
import { themeInitScript } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: { default: "Studiedashboard", template: "%s · Studiedashboard" },
  description: "Je Notion-aantekeningen en handgeschreven notities als leeromgeving met oefentoetsen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
