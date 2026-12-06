import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-serif-4";
import "./globals.css";
import { Sidebar, type NavChapter } from "@/components/sidebar";
import { themeInitScript } from "@/components/theme-toggle";
import { readCourse, readProgress } from "@/lib/data";
import { activeChapters, chapterMastery, masteryBand } from "@/lib/mastery";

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
      <body className="min-h-dvh">
        <div className="lg:flex">
          <Suspense fallback={<SidebarSkeleton />}>
            <SidebarLoader />
          </Suspense>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}

async function SidebarLoader() {
  await connection();
  const [course, progress] = await Promise.all([readCourse(), readProgress()]);
  const chapters: NavChapter[] = activeChapters(course).map((c) => ({
    id: c.id,
    title: c.title,
    mastery: chapterMastery(c, progress),
    subs: c.subchapters.map((s) => ({ id: s.id, title: s.title, tone: masteryBand(progress.mastery[s.id]).tone })),
  }));
  return <Sidebar courseTitle={course.title} chapters={chapters} lastSyncedAt={course.lastSyncedAt} />;
}

function SidebarSkeleton() {
  return <div className="hidden h-dvh w-72 shrink-0 border-r border-line bg-surface lg:block" aria-hidden />;
}
