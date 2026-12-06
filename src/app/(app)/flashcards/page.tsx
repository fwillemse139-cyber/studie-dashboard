import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Layers } from "lucide-react";
import { PageSkeleton } from "@/components/page-skeleton";
import { getData } from "@/lib/request-data";
import { activeChapters, chapterMastery } from "@/lib/mastery";

export const metadata = { title: "Flashcards" };

export default function FlashcardsIndex() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { course, questions, progress } = await getData();
  const chapters = activeChapters(course);
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:px-10 lg:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Flashcards</h1>
      <p className="mt-2 text-ink-soft">
        Snelle active recall per hoofdstuk. Kaarten die je niet wist komen aan het eind van de stapel terug.
      </p>
      <ul className="mt-6 space-y-3">
        {chapters.map((c, i) => {
          const n = questions.filter((q) => q.chapterId === c.id && q.type === "flashcard").length;
          return (
            <li key={c.id}>
              <Link href={`/flashcards/${c.id}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 hover:border-pen/40">
                <Layers className="size-6 shrink-0 text-pen" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold group-hover:text-pen">{i + 1}. {c.title}</p>
                  <p className="text-sm text-ink-faint">{n} kaarten · beheersing {chapterMastery(c, progress)}%</p>
                </div>
                <ArrowRight className="size-5 text-ink-faint group-hover:text-pen" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
