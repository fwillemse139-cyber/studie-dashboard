import { Suspense } from "react";
import { connection } from "next/server";
import { Sidebar, type NavChapter } from "@/components/sidebar";
import { readCourse } from "@/lib/data";
import { activeChapters, chapterMastery, masteryBand } from "@/lib/mastery";
import { currentUser, loadProgress } from "@/lib/progress-store";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="lg:flex">
      <Suspense fallback={<SidebarSkeleton />}>
        <SidebarLoader />
      </Suspense>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

async function SidebarLoader() {
  await connection();
  const [course, progress, user] = await Promise.all([readCourse(), loadProgress(), currentUser()]);
  const chapters: NavChapter[] = activeChapters(course).map((c) => ({
    id: c.id,
    title: c.title,
    mastery: chapterMastery(c, progress),
    subs: c.subchapters.map((s) => ({ id: s.id, title: s.title, tone: masteryBand(progress.mastery[s.id]).tone })),
  }));
  return <Sidebar courseTitle={course.title} chapters={chapters} lastSyncedAt={course.lastSyncedAt} userEmail={user?.email ?? null} />;
}

function SidebarSkeleton() {
  return <div className="hidden h-dvh w-72 shrink-0 border-r border-line bg-surface lg:block" aria-hidden />;
}
