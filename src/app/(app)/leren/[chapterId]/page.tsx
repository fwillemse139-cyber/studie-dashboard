import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Layers, Target } from "lucide-react";
import { MasteryPill, MasteryStrip } from "@/components/mastery";
import { PageSkeleton } from "@/components/page-skeleton";
import { getData } from "@/lib/request-data";
import { activeChapters, chapterMastery } from "@/lib/mastery";

export default function ChapterPage({ params }: { params: Promise<{ chapterId: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Chapter params={params} />
    </Suspense>
  );
}

async function Chapter({ params }: { params: Promise<{ chapterId: string }> }) {
  const { chapterId } = await params;
  const { course, questions, progress } = await getData();
  const chapters = activeChapters(course);
  const index = chapters.findIndex((c) => c.id === chapterId);
  const chapter = chapters[index];
  if (!chapter) notFound();

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 lg:px-10 lg:py-10">
      <p className="text-sm text-ink-faint">Hoofdstuk {index + 1}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">{chapter.title}</h1>
      <p className="prose-lesson mt-4 text-ink-soft">{chapter.summary}</p>

      <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-medium">Beheersing van dit hoofdstuk</span>
          <span className="tabular-nums text-ink-soft">{chapterMastery(chapter, progress)}%</span>
        </div>
        <MasteryStrip subs={chapter.subchapters} mastery={progress.mastery} animate />
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link href={`/toets?scope=chapter&id=${chapter.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-pen px-3.5 py-2 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
            <Target className="size-4" aria-hidden /> Toets heel hoofdstuk
          </Link>
          <Link href={`/flashcards/${chapter.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 font-medium hover:bg-surface-2">
            <Layers className="size-4" aria-hidden /> Flashcards
          </Link>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold tracking-tight">Onderdelen</h2>
      <ol className="mt-4 space-y-3">
        {chapter.subchapters.map((s, i) => {
          const qn = questions.filter((q) => q.subchapterId === s.id && q.type !== "flashcard").length;
          return (
            <li key={s.id}>
              <Link href={`/leren/${chapter.id}/${s.id}`} className="group flex gap-4 rounded-2xl border border-line bg-surface p-5 hover:border-pen/40">
                <span className="mt-0.5 text-sm text-ink-faint tabular-nums">{index + 1}.{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-semibold group-hover:text-pen">{s.title}</h3>
                    <MasteryPill m={progress.mastery[s.id]} />
                  </div>
                  <p className="mt-1.5 text-[0.95rem] text-ink-soft">{s.summary}</p>
                  <p className="mt-2 text-sm text-ink-faint">
                    {s.keyTerms.length} kernbegrippen, {qn} oefenvragen
                    {s.blocks.some((b) => b.type === "photoNote") && ", met foto-aantekening"}
                  </p>
                </div>
                <ArrowRight className="mt-1 size-4 shrink-0 text-ink-faint group-hover:text-pen" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
