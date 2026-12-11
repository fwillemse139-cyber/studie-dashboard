import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, BookOpenCheck, Camera, ExternalLink, FileText, Layers, NotebookText, Target } from "lucide-react";
import { MasteryPill } from "@/components/mastery";
import { PageSkeleton } from "@/components/page-skeleton";
import { RichText } from "@/components/rich-text";
import { Objectives, StudyGuide } from "@/components/study-guide";
import { TheoryBlocks } from "@/components/theory-blocks";
import { getData } from "@/lib/request-data";
import { activeChapters, activeSubchapters } from "@/lib/mastery";
import { loadStudyModule } from "@/lib/study";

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

  const study = await loadStudyModule(sub.id);
  const all = activeSubchapters(course);
  const pos = all.findIndex((s) => s.id === sub.id);
  const prev = all[pos - 1];
  const next = all[pos + 1];
  const quizCount = questions.filter((q) => q.subchapterId === sub.id && q.type !== "flashcard").length;
  const cardCount = questions.filter((q) => q.subchapterId === sub.id && q.type === "flashcard").length;
  const hasNotes = sub.blocks.length > 0;

  const steps = [
    study?.objectives.length ? { href: "#objectives", label: "Objectives" } : null,
    study?.guide ? { href: "#guide", label: "Study guide" } : null,
    hasNotes ? { href: "#notes", label: "Your notes" } : null,
    { href: "#practice", label: "Practice" },
  ].filter((s): s is { href: string; label: string } => s !== null);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:px-10 lg:py-10">
      <nav className="text-sm text-ink-faint" aria-label="Breadcrumb">
        <Link href={`/leren/${chapter.id}`} className="hover:text-pen">
          {chapterIndex + 1}. {chapter.title}
        </Link>
      </nav>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <article className="min-w-0">
          <header>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-lg text-ink-faint tabular-nums">{chapterIndex + 1}.{subIndex + 1}</span>
              {study && <span className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-soft">{study.code}</span>}
              <MasteryPill m={progress.mastery[sub.id]} />
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-[2.4rem] md:leading-tight">{stripNumber(sub.title)}</h1>
            <Sources sources={sub.sources} />
          </header>

          <nav aria-label="How to study this module" className="mt-6 rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="text-sm font-medium text-ink-soft">How to study this module</p>
            <ol className="mt-2 flex flex-wrap gap-x-1 gap-y-2 text-sm">
              {steps.map((s, i) => (
                <li key={s.href} className="flex items-center gap-1">
                  <a href={s.href} className="rounded-lg px-2.5 py-1 font-medium text-pen hover:bg-pen-soft">
                    {i + 1}. {s.label}
                  </a>
                  {i < steps.length - 1 && <ArrowRight className="size-3.5 text-ink-faint" aria-hidden />}
                </li>
              ))}
            </ol>
          </nav>

          {study && study.objectives.length > 0 && (
            <section id="objectives" aria-labelledby="objectives-title" className="mt-10 scroll-mt-20">
              <h2 id="objectives-title" className="text-xl font-semibold tracking-tight">Learning objectives</h2>
              <p className="mt-1 text-sm text-ink-faint">What you should be able to do after this module. Derived from your Notion notes.</p>
              <div className="mt-4">
                <Objectives objectives={study.objectives} />
              </div>
            </section>
          )}

          <section id="guide" aria-labelledby="guide-title" className="mt-12 scroll-mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
              <h2 id="guide-title" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                <BookOpenCheck className="size-5 text-pen" aria-hidden /> Study guide
              </h2>
              <span className="text-xs text-ink-faint">Written for this dashboard · not part of your notes</span>
            </div>
            <div className="mt-6">
              {study?.guide ? (
                <StudyGuide guide={study.guide} />
              ) : (
                <p className="rounded-xl bg-surface-2 px-4 py-3 text-ink-soft">
                  {study?.objectives.length
                    ? "There is no study guide for this module yet. Work through the objectives above with your notes below, then practise."
                    : "There is no study guide for this module yet, and too few Notion notes to derive learning objectives."}
                </p>
              )}
            </div>
          </section>

          {hasNotes && (
            <section id="notes" aria-labelledby="notes-title" className="mt-14 scroll-mt-20">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                <h2 id="notes-title" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                  <NotebookText className="size-5 text-pen" aria-hidden /> Your Notion notes
                </h2>
                <span className="text-xs text-ink-faint">Synced from Notion, shown as written</span>
              </div>
              <div className="mt-6">
                <TheoryBlocks blocks={sub.blocks} />
              </div>
            </section>
          )}

          <section id="practice" aria-labelledby="practice-title" className="mt-12 scroll-mt-20 rounded-2xl border border-line bg-surface p-6">
            <h2 id="practice-title" className="font-semibold">Practise this module</h2>
            <p className="mt-1 text-sm text-ink-soft">Test yourself straight after studying. Your mastery score updates automatically.</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <Link href={`/toets?scope=subchapter&id=${sub.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-pen px-4 py-2 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
                <Target className="size-4" aria-hidden /> Quiz this module ({quizCount})
              </Link>
              <Link href={`/flashcards/${chapter.id}?sub=${sub.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 font-medium hover:bg-surface-2">
                <Layers className="size-4" aria-hidden /> Flashcards ({cardCount})
              </Link>
              {study && (
                <Link href={`/oefenen?module=${study.code}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-4 py-2 font-medium hover:bg-surface-2">
                  <BookOpenCheck className="size-4" aria-hidden /> CFA-style questions
                </Link>
              )}
            </div>
          </section>

          <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Previous and next module">
            {prev ? (
              <Link href={`/leren/${prev.chapterId}/${prev.id}`} className="group rounded-xl border border-line p-4 hover:border-pen/40">
                <span className="flex items-center gap-1 text-sm text-ink-faint"><ArrowLeft className="size-3.5" aria-hidden /> Previous</span>
                <span className="mt-0.5 block font-medium group-hover:text-pen">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link href={`/leren/${next.chapterId}/${next.id}`} className="group rounded-xl border border-line p-4 text-right hover:border-pen/40">
                <span className="flex items-center justify-end gap-1 text-sm text-ink-faint">Next <ArrowRight className="size-3.5" aria-hidden /></span>
                <span className="mt-0.5 block font-medium group-hover:text-pen">{next.title}</span>
              </Link>
            )}
          </nav>
        </article>

        <aside className="xl:sticky xl:top-8 xl:self-start">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Key terms</h2>
            <p className="mt-0.5 text-xs text-ink-faint">Highlighted in your Notion notes</p>
            {sub.keyTerms.length === 0 ? (
              <p className="mt-3 text-sm text-ink-soft">No highlighted terms in this module.</p>
            ) : (
              <dl className="mt-3 space-y-3.5">
                {sub.keyTerms.map((k) => (
                  <div key={k.term}>
                    <dt className="font-medium">
                      <span className="marker">{k.term}</span>
                    </dt>
                    {k.definition && <dd className="mt-1 text-sm leading-relaxed text-ink-soft"><RichText text={k.definition} /></dd>}
                    {k.image && (
                      <dd className="mt-1.5 rounded-lg border border-line bg-white p-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element -- static image from Notion */}
                        <img src={k.image} alt={`Formula or explanation for ${k.term}, from your Notion notes`} className="max-h-28 max-w-full" loading="lazy" />
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/** "6: Fixed-Income Bond Valuation" -> "Fixed-Income Bond Valuation" (the number is shown separately). */
function stripNumber(title: string) {
  return title.replace(/^\d+\s*:\s*/, "");
}

function Sources({ sources }: { sources: Awaited<ReturnType<typeof getData>>["course"]["chapters"][number]["subchapters"][number]["sources"] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2 text-xs text-ink-faint" aria-label="Sources">
      {sources.map((s, i) => (
        <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1">
          {s.kind === "notion" && (
            <>
              <FileText className="size-3.5" aria-hidden />
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-pen">
                  Notion page <ExternalLink className="size-3" aria-hidden />
                </a>
              ) : "Notion page"}
            </>
          )}
          {s.kind === "photo" && (
            <>
              <Camera className="size-3.5" aria-hidden /> Photo: {s.file.split("/").pop()}
            </>
          )}
          {s.kind === "manual" && (
            <>
              <FileText className="size-3.5" aria-hidden /> {s.note === "mock-dataset" ? "Sample data" : "Manual"}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
