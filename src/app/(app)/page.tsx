import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BookOpen, Flame, Layers, Play, Target } from "lucide-react";
import { MasteryBar, MasteryPill, MasteryStrip } from "@/components/mastery";
import { PageSkeleton } from "@/components/page-skeleton";
import { getData, requestSeed } from "@/lib/request-data";
import { loadChapterMeta, loadStudyIndex } from "@/lib/study";
import {
  activeChapters, activeSubchapters, chapterMastery, courseMastery, daysSince,
  masteryBand, reviewAdvice, streak, toneForScore, weakSpots,
} from "@/lib/mastery";

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

function greeting(d: Date) {
  const h = d.getHours();
  return h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function scopeLabel(scope: string, targetTitle: string | undefined) {
  if (scope === "smart") return "Smart mix";
  if (scope === "flashcards") return `Flashcards${targetTitle ? `: ${targetTitle}` : ""}`;
  return targetTitle ?? "Quiz";
}

async function Dashboard() {
  const [{ course, questions, progress }, studyIndex, meta] = await Promise.all([getData(), loadStudyIndex(), loadChapterMeta()]);
  const now = new Date(await requestSeed());
  const chapters = activeChapters(course);
  const subs = activeSubchapters(course);
  const overall = courseMastery(course, progress);
  const advice = reviewAdvice(course, progress, now).slice(0, 4);
  const weak = weakSpots(course, progress);
  const days = streak(progress, now);
  const practiced = subs.filter((s) => (progress.mastery[s.id]?.attempts ?? 0) > 0).length;
  const titles = new Map<string, string>([...chapters.map((c) => [c.id, c.title] as const), ...subs.map((s) => [s.id, s.title] as const)]);
  const recent = [...progress.sessions].reverse().slice(0, 4);
  const smartCount = Math.min(10, questions.filter((q) => q.type !== "flashcard").length);
  const sinceLast = daysSince(progress.lastStudiedAt, now);
  // First module (in course order) that has not been practised yet.
  const nextUp = subs.find((s) => (progress.mastery[s.id]?.attempts ?? 0) === 0) ?? subs[0];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:px-10 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-[2.5rem] md:leading-tight">{greeting(now)}.</h1>
          <p className="mt-1.5 text-ink-soft">
            {course.title}
            {course.context && <span className="text-ink-faint">, {course.context}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm">
          <Flame className={`size-4 ${days > 0 ? "text-amber" : "text-ink-faint"}`} aria-hidden />
          {days > 0 ? (
            <span><strong className="font-semibold">{days}-day</strong> study streak</span>
          ) : (
            <span>Start a new streak today</span>
          )}
        </div>
      </header>

      {/* Start here: the next module to study */}
      {nextUp && (
        <section aria-labelledby="start-title" className="mt-8 rounded-2xl border border-pen/30 bg-pen-soft/40 p-6">
          <p id="start-title" className="text-sm font-medium text-pen">{practiced === 0 ? "Start here" : "Continue where you left off"}</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold tracking-tight">{nextUp.title.replace(/^\d+\s*:\s*/, "")}</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {titles.get(nextUp.chapterId)} · {studyIndex[nextUp.id]?.guide ? "study guide, objectives and notes" : studyIndex[nextUp.id]?.objectives ? "objectives and notes" : "notes"}
              </p>
            </div>
            <Link href={`/leren/${nextUp.chapterId}/${nextUp.id}`} className="inline-flex items-center gap-2 rounded-xl bg-pen px-5 py-3 font-medium text-white shadow-sm hover:brightness-110 dark:text-[#10172a]">
              <BookOpen className="size-4" aria-hidden /> Study this module
            </Link>
          </div>
          <ol className="mt-5 grid gap-2 text-sm text-ink-soft sm:grid-cols-4">
            {["Read the objectives", "Work through the study guide", "Check your Notion notes", "Quiz yourself"].map((step, i) => (
              <li key={step} className="flex items-center gap-2">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-pen" aria-hidden>{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Review today + overall mastery */}
      <section className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-xl font-semibold tracking-tight">
            <span className="marker">Review today</span>
          </h2>
          {advice.length > 0 ? (
            <>
              <p className="mt-2 text-sm text-ink-soft">
                Based on your mistakes and how long ago you last practised.
              </p>
              <ul className="mt-4 divide-y divide-line">
                {advice.map((a) => (
                  <li key={a.subchapter.id}>
                    <Link href={`/toets?scope=subchapter&id=${a.subchapter.id}`} className="group flex items-center gap-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium group-hover:text-pen">{a.subchapter.title}</p>
                        <p className="truncate text-sm text-ink-faint">{a.reason}</p>
                      </div>
                      <MasteryPill m={a.mastery} />
                      <ArrowRight className="size-4 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-pen" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-ink-soft">
              {practiced === 0
                ? "Nothing practised yet. Study a module and take its quiz; what you need to review will then appear here."
                : "Nothing overdue. Study a new module or take a smart mix to stay sharp."}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/toets?scope=smart"
              className="inline-flex items-center gap-2 rounded-xl bg-pen px-5 py-3 font-medium text-white shadow-sm hover:brightness-110 dark:text-[#10172a]"
            >
              <Play className="size-4" aria-hidden />
              Start smart mix ({smartCount} questions)
            </Link>
            <Link href="/flashcards" className="inline-flex items-center gap-2 rounded-xl border border-line px-5 py-3 font-medium hover:bg-surface-2">
              <Layers className="size-4" aria-hidden />
              Flashcards
            </Link>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-line bg-surface p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight">Mastery</h2>
            <p className="text-sm text-ink-faint">
              {practiced} of {subs.length} modules practised
            </p>
          </div>
          <p className="mt-4 text-5xl font-semibold tracking-tight tabular-nums">
            {overall}
            <span className="text-2xl text-ink-faint">%</span>
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {sinceLast === null ? "Not studied yet" : sinceLast === 0 ? "Studied today" : sinceLast === 1 ? "Last studied yesterday" : `Last studied ${sinceLast} days ago`}
          </p>
          <div className="mt-auto space-y-4 pt-6">
            {chapters.map((c) => (
              <div key={c.id}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <Link href={`/leren/${c.id}`} className="truncate font-medium hover:text-pen">{c.title}</Link>
                  <span className="text-ink-faint tabular-nums">{chapterMastery(c, progress)}%</span>
                </div>
                <MasteryStrip subs={c.subchapters} mastery={progress.mastery} animate />
              </div>
            ))}
            <Legend />
          </div>
        </div>
      </section>

      {/* Chapters */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">Chapters</h2>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
          {chapters.map((c, i) => {
            const score = chapterMastery(c, progress);
            const qCount = questions.filter((q) => q.chapterId === c.id && q.type !== "flashcard").length;
            const fcCount = questions.filter((q) => q.chapterId === c.id && q.type === "flashcard").length;
            return (
              <article key={c.id} className="flex flex-col rounded-2xl border border-line bg-surface p-6">
                <p className="text-sm text-ink-faint">
                  Chapter {i + 1} · {c.subchapters.length} modules
                  {meta[c.id]?.weight && <> · {meta[c.id].weight![0]}–{meta[c.id].weight![1]}% of exam</>}
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">
                  <Link href={`/leren/${c.id}`} className="hover:text-pen">{c.title}</Link>
                </h3>
                <p className="mt-2 text-[0.95rem] text-ink-soft">{c.subchapters.filter((s) => studyIndex[s.id]?.guide).length} study guides · {c.subchapters.filter((s) => studyIndex[s.id]?.objectives).length} modules with objectives</p>
                <div className="mt-5 flex items-center gap-3">
                  <MasteryBar value={score} tone={toneForScore(score, c.subchapters.some((s) => (progress.mastery[s.id]?.attempts ?? 0) > 0))} />
                  <span className="text-sm tabular-nums text-ink-soft">{score}%</span>
                </div>
                <div className="mt-5 flex flex-wrap gap-2 text-sm">
                  <Link href={`/leren/${c.id}/${c.subchapters[0]?.id ?? ""}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 hover:bg-surface-2">
                    <BookOpen className="size-4" aria-hidden /> Study
                  </Link>
                  <Link href={`/toets?scope=chapter&id=${c.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 hover:bg-surface-2">
                    <Target className="size-4" aria-hidden /> Quiz ({qCount})
                  </Link>
                  <Link href={`/flashcards/${c.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 hover:bg-surface-2">
                    <Layers className="size-4" aria-hidden /> Flashcards ({fcCount})
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold tracking-tight">Weak spots</h2>
          {weak.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">No modules below 65%. Well done.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {weak.map(({ sub, m }) => (
                <li key={sub.id} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/leren/${sub.chapterId}/${sub.id}`} className="block truncate font-medium hover:text-pen">{sub.title}</Link>
                    <MasteryBar value={m!.score} tone={masteryBand(m).tone} className="mt-1.5" />
                  </div>
                  <Link href={`/toets?scope=subchapter&id=${sub.id}`} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-pen hover:bg-pen-soft">
                    Practise
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold tracking-tight">Recent sessions</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">No quizzes taken yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {recent.map((s) => {
                const d = daysSince(s.completedAt, now) ?? 0;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{scopeLabel(s.scope, s.targetId ? titles.get(s.targetId) : undefined)}</p>
                      <p className="text-ink-faint">
                        {d === 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`}, {s.answers.length} questions
                      </p>
                    </div>
                    <span className={`font-semibold tabular-nums ${s.scorePct >= 70 ? "text-green" : s.scorePct >= 50 ? "text-amber" : "text-red"}`}>
                      {s.scorePct}%
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function Legend() {
  const items = [
    ["bg-green", "Mastered"],
    ["bg-pen", "On track"],
    ["bg-amber", "Shaky"],
    ["bg-red", "Weak"],
    ["bg-surface-2 ring-1 ring-line", "New"],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-faint">
      {items.map(([c, l]) => (
        <li key={l} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-sm ${c}`} aria-hidden />
          {l}
        </li>
      ))}
    </ul>
  );
}
