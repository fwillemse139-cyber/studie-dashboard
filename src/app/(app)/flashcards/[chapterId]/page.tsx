import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Flashcards } from "@/components/flashcards";
import { PageSkeleton } from "@/components/page-skeleton";
import { getData, requestSeed } from "@/lib/request-data";
import { activeChapters, shuffle } from "@/lib/mastery";
import type { Flashcard } from "@/lib/schema";

type Params = Promise<{ chapterId: string }>;
type SP = Promise<{ sub?: string }>;

export default function FlashcardPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ params, searchParams }: { params: Params; searchParams: SP }) {
  const [{ chapterId }, { sub }] = await Promise.all([params, searchParams]);
  const { course, questions } = await getData();
  const chapter = activeChapters(course).find((c) => c.id === chapterId);
  if (!chapter) notFound();
  const subchapter = sub ? chapter.subchapters.find((s) => s.id === sub) : undefined;

  const activeSubs = new Set(chapter.subchapters.map((s) => s.id));
  const cards = questions
    .filter((q): q is Flashcard => q.type === "flashcard" && activeSubs.has(q.subchapterId))
    .filter((q) => !subchapter || q.subchapterId === subchapter.id);


  // Willekeurige volgorde per sessie
  const shuffled = shuffle(cards, await requestSeed());

  return (
    <Flashcards
      title={subchapter ? subchapter.title : chapter.title}
      chapterId={chapter.id}
      cards={shuffled}
      subTitles={Object.fromEntries(chapter.subchapters.map((s) => [s.id, s.title]))}
      backHref={subchapter ? `/leren/${chapter.id}/${subchapter.id}` : `/leren/${chapter.id}`}
    />
  );
}
