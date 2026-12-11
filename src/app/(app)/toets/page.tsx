import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Shuffle } from "lucide-react";
import { MasteryPill } from "@/components/mastery";
import { PageSkeleton } from "@/components/page-skeleton";
import { Quiz, type QuizQuestion } from "@/components/quiz";
import { getData, requestSeed } from "@/lib/request-data";
import { activeChapters, activeSubchapters, buildQuiz } from "@/lib/mastery";

export const metadata = { title: "Practice quiz" };

type SP = Promise<{ scope?: string; id?: string; r?: string }>;

export default function ToetsPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ToetsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ToetsContent({ searchParams }: { searchParams: SP }) {
  const { scope, id = null, r } = await searchParams;
  const { course, questions, progress } = await getData();

  if (scope !== "smart" && scope !== "chapter" && scope !== "subchapter") {
    return picker();
  }

  const subs = activeSubchapters(course);
  const subTitles = Object.fromEntries(subs.map((s) => [s.id, s.title]));
  let title = "Smart mix";
  let backHref = "/";
  if (scope === "chapter") {
    const ch = activeChapters(course).find((c) => c.id === id);
    if (!ch) notFound();
    title = ch.title;
    backHref = `/leren/${ch.id}`;
  } else if (scope === "subchapter") {
    const s = subs.find((x) => x.id === id);
    if (!s) notFound();
    title = s.title;
    backHref = `/leren/${s.chapterId}/${s.id}`;
  }

  const seed = Number(r) || (await requestSeed());
  const quiz = buildQuiz(scope, id, course, questions, progress, { seed }) as QuizQuestion[];
  const retryHref = `/toets?scope=${scope}${id ? `&id=${id}` : ""}&r=${seed + 1}`;

  return (
    <Quiz
      key={`${scope}-${id}-${seed}`}
      title={title}
      scope={scope}
      targetId={id}
      questions={quiz}
      subTitles={subTitles}
      backHref={backHref}
      retryHref={retryHref}
    />
  );

  function picker() {
    const chapters = activeChapters(course);
    const count = (pred: (q: (typeof questions)[number]) => boolean) => questions.filter((q) => q.type !== "flashcard" && pred(q)).length;
    return (
      <div className="mx-auto max-w-4xl px-5 py-8 lg:px-10 lg:py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Practice quiz</h1>
        <p className="mt-2 text-ink-soft">Choose what to quiz. Your mastery score updates after every quiz.</p>

        <Link href="/toets?scope=smart" className="group mt-6 flex items-center gap-4 rounded-2xl border-2 border-pen/30 bg-pen-soft p-5 hover:border-pen">
          <Shuffle className="size-6 shrink-0 text-pen" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">Smart mix</p>
            <p className="text-sm text-ink-soft">Questions you got wrong before, topped up with your weakest modules.</p>
          </div>
          <ArrowRight className="size-5 text-pen" aria-hidden />
        </Link>

        {chapters.map((ch, i) => (
          <section key={ch.id} className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight">{i + 1}. {ch.title}</h2>
              <Link href={`/toets?scope=chapter&id=${ch.id}`} className="text-sm font-medium text-pen hover:underline">
                Whole chapter ({plural(count((q) => q.chapterId === ch.id), "question")})
              </Link>
            </div>
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
              {ch.subchapters.map((s) => (
                <li key={s.id}>
                  <Link href={`/toets?scope=subchapter&id=${s.id}`} className="group flex items-center gap-3 px-5 py-3.5">
                    <span className="min-w-0 flex-1 truncate font-medium group-hover:text-pen">{s.title}</span>
                    <span className="hidden text-sm text-ink-faint sm:inline">{plural(count((q) => q.subchapterId === s.id), "question")}</span>
                    <MasteryPill m={progress.mastery[s.id]} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
