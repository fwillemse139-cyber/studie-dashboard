import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Camera, ExternalLink, FileText, Layers, Target } from "lucide-react";
import { MasteryPill } from "@/components/mastery";
import { PageSkeleton } from "@/components/page-skeleton";
import { TheoryBlocks } from "@/components/theory-blocks";
import { getData } from "@/lib/request-data";
import { activeChapters, activeSubchapters } from "@/lib/mastery";

type Params = Promise<{ chapterId: string; subchapterId: string }>;

export default function SubchapterPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reader params={params} />
    </Suspense>
  );
}

async function Reader({ params }: { params: Params }) {
  const { chapterId, subchapterId } = await params;
  const { course, questions, progress } = await getData();
  const chapters = activeChapters(course);
  const chapterIndex = chapters.findIndex((c) => c.id === chapterId);
  const chapter = chapters[chapterIndex];
  const subIndex = chapter?.subchapters.findIndex((s) => s.id === subchapterId) ?? -1;
  const sub = chapter?.subchapters[subIndex];
  if (!chapter || !sub) notFound();

  const all = activeSubchapters(course);
  const pos = all.findIndex((s) => s.id === sub.id);
  const prev = all[pos - 1];
  const next = all[pos + 1];
  const quizCount = questions.filter((q) => q.subchapterId === sub.id && q.type !== "flashcard").length;
  const cardCount = questions.filter((q) => q.subchapterId === sub.id && q.type === "flashcard").length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:px-10 lg:py-10">
      <nav className="text-sm text-ink-faint" aria-label="Kruimelpad">
        <Link href={`/leren/${chapter.id}`} className="hover:text-pen">
          {chapterIndex + 1}. {chapter.title}
        </Link>
      </nav>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <article className="min-w-0">
          <header>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-lg text-ink-faint tabular-nums">{chapterIndex + 1}.{subIndex + 1}</span>
              <MasteryPill m={progress.mastery[sub.id]} />
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-[2.4rem] md:leading-tight">{sub.title}</h1>
            <p className="prose-lesson mt-4 text-[1.2rem] text-ink-soft">{sub.summary}</p>
            <Sources sources={sub.sources} />
          </header>

          <div className="mt-8 border-t border-line pt-8">
            <TheoryBlocks blocks={sub.blocks} />
          </div>

          <div className="mt-12 rounded-2xl border border-line bg-surface p-6">
            <p className="font-semibold">Klaar met lezen?</p>
            <p className="mt-1 text-sm text-ink-soft">Test direct of het is blijven hangen. Je beheersingsscore wordt automatisch bijgewerkt.</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <Link href={`/toets?scope=subchapter&id=${sub.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-pen px-4 py-2 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
                <Target className="size-4" aria-hidden /> Toets dit onderdeel ({quizCount})
              </Link>
              <Link href={`/flashcards/${chapter.id}?sub=${sub.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 font-medium hover:bg-surface-2">
                <Layers className="size-4" aria-hidden /> Flashcards ({cardCount})
              </Link>
            </div>
          </div>

          <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Vorige en volgende">
            {prev ? (
              <Link href={`/leren/${prev.chapterId}/${prev.id}`} className="group rounded-xl border border-line p-4 hover:border-pen/40">
                <span className="flex items-center gap-1 text-sm text-ink-faint"><ArrowLeft className="size-3.5" aria-hidden /> Vorige</span>
                <span className="mt-0.5 block font-medium group-hover:text-pen">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link href={`/leren/${next.chapterId}/${next.id}`} className="group rounded-xl border border-line p-4 text-right hover:border-pen/40">
                <span className="flex items-center justify-end gap-1 text-sm text-ink-faint">Volgende <ArrowRight className="size-3.5" aria-hidden /></span>
                <span className="mt-0.5 block font-medium group-hover:text-pen">{next.title}</span>
              </Link>
            )}
          </nav>
        </article>

        <aside className="xl:sticky xl:top-8 xl:self-start">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Kernbegrippen</h2>
            <dl className="mt-3 space-y-3.5">
              {sub.keyTerms.map((k) => (
                <div key={k.term}>
                  <dt className="font-medium">
                    <span className="marker">{k.term}</span>
                  </dt>
                  {k.definition && <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{k.definition}</dd>}
                  {k.image && (
                    <dd className="mt-1.5 rounded-lg border border-line bg-white p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element -- statische afbeelding uit Notion */}
                      <img src={k.image} alt={`Formule of uitleg bij ${k.term}`} className="max-h-28 max-w-full" loading="lazy" />
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Sources({ sources }: { sources: Awaited<ReturnType<typeof getData>>["course"]["chapters"][number]["subchapters"][number]["sources"] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2 text-xs text-ink-faint">
      {sources.map((s, i) => (
        <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1">
          {s.kind === "notion" && (
            <>
              <FileText className="size-3.5" aria-hidden />
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-pen">
                  Notion <ExternalLink className="size-3" aria-hidden />
                </a>
              ) : "Notion"}
            </>
          )}
          {s.kind === "photo" && (
            <>
              <Camera className="size-3.5" aria-hidden /> Foto: {s.file.split("/").pop()}
            </>
          )}
          {s.kind === "manual" && (
            <>
              <FileText className="size-3.5" aria-hidden /> {s.note === "mock-dataset" ? "Voorbeelddata" : "Handmatig"}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
