"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, CircleCheck, CircleX, Eye, RotateCcw, X } from "lucide-react";
import type { AttemptResult, MultipleChoiceQuestion, OpenQuestion, QuizScope } from "@/lib/schema";

const DIFFICULTY_LABEL: Record<string, string> = { basis: "Basic", gemiddeld: "Intermediate", gevorderd: "Advanced" };
export type QuizQuestion = MultipleChoiceQuestion | OpenQuestion;

interface Props {
  title: string;
  scope: Exclude<QuizScope, "flashcards">;
  targetId: string | null;
  questions: QuizQuestion[];
  subTitles: Record<string, string>;
  backHref: string;
  /** URL voor een nieuwe ronde (nieuwe selectie/volgorde). */
  retryHref: string;
}

type Answer = { result: AttemptResult; selected?: string; text?: string };

const RESULT_LABEL: Record<AttemptResult, string> = { 1: "Correct", 0.5: "Partly correct", 0: "Wrong" };
const RESULT_ACTIVE: Record<AttemptResult, string> = {
  1: "border-green bg-green-soft text-green",
  0.5: "border-amber bg-amber-soft text-amber",
  0: "border-red bg-red-soft text-red",
};

export function Quiz({ title, scope, targetId, questions: initial, subTitles, backHref, retryHref }: Props) {
  // Vragen vastleggen bij de start: een refresh (na opslaan) mag de lopende toets niet wijzigen.
  const [questions] = useState(initial);
  const router = useRouter();
  const startedAt = useRef(new Date().toISOString());
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [saved, setSaved] = useState<null | { before: Record<string, number | null>; after: Record<string, number> }>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const finished = index >= questions.length;
  const submitted = useRef(false);

  const q = questions[index];
  const answer = q ? answers[q.id] : undefined;
  const setAnswer = (a: Answer) => setAnswers((prev) => ({ ...prev, [q.id]: a }));
  const next = useCallback(() => setIndex((i) => i + 1), []);

  // Opslaan zodra de toets klaar is.
  useEffect(() => {
    if (!finished || submitted.current || questions.length === 0) return;
    submitted.current = true;
    const payload = {
      scope,
      targetId,
      startedAt: startedAt.current,
      answers: questions.map((x) => ({ questionId: x.id, subchapterId: x.subchapterId, chapterId: x.chapterId, result: answers[x.id]?.result ?? 0 })),
    };
    fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error ?? r.statusText);
        setSaved(await r.json());
        router.refresh();
      })
      .catch((e) => setSaveError(e instanceof Error ? e.message : String(e)));
  }, [finished, questions, answers, scope, targetId, router]);

  if (questions.length === 0) {
    return (
      <Shell title={title} backHref={backHref}>
        <p className="mt-8 text-ink-soft">There are no quiz questions for this selection yet. Run a sync to generate questions, or choose another module.</p>
      </Shell>
    );
  }

  if (finished) {
    return <Results title={title} questions={questions} answers={answers} subTitles={subTitles} saved={saved} saveError={saveError} backHref={backHref} retryHref={retryHref} />;
  }

  return (
    <Shell title={title} backHref={backHref}>
      <div className="mt-6 flex items-center gap-3 text-sm text-ink-faint">
        <span className="tabular-nums">Question {index + 1} of {questions.length}</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-pen transition-[width] duration-300" style={{ width: `${(index / questions.length) * 100}%` }} />
        </div>
      </div>

      <section key={q.id} className="mt-6 rounded-2xl border border-line bg-surface p-6 md:p-8" aria-live="polite">
        <p className="text-sm text-ink-faint">
          {subTitles[q.subchapterId]} · {q.type === "mc" ? "Multiple choice" : "Open question"} · {DIFFICULTY_LABEL[q.difficulty] ?? q.difficulty}
        </p>
        <h2 className="mt-2 font-serif text-xl leading-snug md:text-2xl">{q.prompt}</h2>
        {q.type === "mc" ? (
          <McQuestion q={q} answer={answer} onAnswer={setAnswer} />
        ) : (
          <OpenQuestionView q={q} answer={answer} onAnswer={setAnswer} />
        )}
      </section>

      {answer && (
        <div className="mt-5 flex justify-end">
          <NextButton onClick={next} last={index === questions.length - 1} />
        </div>
      )}
    </Shell>
  );
}

function Shell({ title, backHref, children }: { title: string; backHref: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink-faint">Practice quiz</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        </div>
        <Link href={backHref} className="rounded-lg p-2 text-ink-faint hover:bg-surface-2 hover:text-ink" aria-label="Stop quiz">
          <X className="size-5" />
        </Link>
      </div>
      {children}
    </div>
  );
}

function NextButton({ onClick, last }: { onClick: () => void; last: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <button ref={ref} onClick={onClick} className="inline-flex items-center gap-2 rounded-xl bg-pen px-5 py-2.5 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
      {last ? "See result" : "Next question"} <ArrowRight className="size-4" aria-hidden />
    </button>
  );
}

function McQuestion({ q, answer, onAnswer }: { q: MultipleChoiceQuestion; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const done = !!answer;
  const choose = useCallback(
    (id: string) => {
      if (done) return;
      onAnswer({ selected: id, result: id === q.correctOptionId ? 1 : 0 });
    },
    [done, onAnswer, q.correctOptionId],
  );

  // Sneltoetsen: 1–4 / a–d
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || e.metaKey || e.ctrlKey || (e.target as HTMLElement).tagName === "TEXTAREA") return;
      const i = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (i >= 0 && q.options[i]) choose(q.options[i].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, done, q.options]);

  return (
    <ul className="mt-6 space-y-2.5">
      {q.options.map((o, i) => {
        const isCorrect = o.id === q.correctOptionId;
        const isSelected = answer?.selected === o.id;
        const state = !done ? "idle" : isCorrect ? "correct" : isSelected ? "wrong" : "muted";
        const cls = {
          idle: "border-line hover:border-pen hover:bg-pen-soft/50",
          correct: "border-green bg-green-soft",
          wrong: "border-red bg-red-soft",
          muted: "border-line opacity-75",
        }[state];
        return (
          <li key={o.id}>
            <button
              onClick={() => choose(o.id)}
              disabled={done}
              className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${cls}`}
            >
              <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${state === "correct" ? "bg-green text-white" : state === "wrong" ? "bg-red text-white" : "bg-surface-2 text-ink-soft"}`}>
                {state === "correct" ? <Check className="size-4" /> : state === "wrong" ? <X className="size-4" /> : String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1">
                <span className="block">{o.text}</span>
                {done && (isSelected || isCorrect) && <span className="mt-1.5 block text-sm leading-relaxed text-ink-soft">{o.explanation}</span>}
              </span>
            </button>
          </li>
        );
      })}
      {done && (
        <li className={`pt-2 text-sm font-medium ${answer.result === 1 ? "text-green" : "text-red"}`}>
          {answer.result === 1 ? "Correct." : "Not quite. This question will come back in your reviews."}
        </li>
      )}
    </ul>
  );
}

function OpenQuestionView({ q, answer, onAnswer }: { q: OpenQuestion; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const [text, setText] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [checked, setChecked] = useState<boolean[]>(() => q.rubric.map(() => false));
  const suggested: AttemptResult = useMemo(() => {
    const n = checked.filter(Boolean).length;
    return n === q.rubric.length ? 1 : n === 0 ? 0 : 0.5;
  }, [checked, q.rubric.length]);

  return (
    <div className="mt-6">
      <label htmlFor={`a-${q.id}`} className="text-sm font-medium">Your answer</label>
      <textarea
        id={`a-${q.id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={revealed}
        rows={5}
        placeholder="Write your answer as you would in the exam…"
        className="mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 font-serif text-[1.05rem] leading-relaxed focus:border-pen focus:outline-none disabled:opacity-80"
      />
      {!revealed ? (
        <button
          onClick={() => setRevealed(true)}
          className="mt-3 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 font-medium hover:bg-surface-2"
        >
          <Eye className="size-4" aria-hidden /> {text.trim() ? "Compare with model answer" : "Show model answer"}
        </button>
      ) : (
        <div className="mt-5 space-y-5">
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="text-sm font-semibold">Model answer</p>
            {q.modelAnswer && <p className="mt-1.5 font-serif leading-relaxed">{q.modelAnswer}</p>}
            {q.modelImage && (
              <div className="mt-2 max-w-full overflow-x-auto rounded-lg border border-line bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- statische afbeelding uit Notion */}
                <img src={q.modelImage} alt="Model answer" className="max-h-64 max-w-full" />
              </div>
            )}
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">Mark your own answer: what did it include?</legend>
            <ul className="mt-2 space-y-2">
              {q.rubric.map((r, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-surface-2">
                    <input
                      type="checkbox"
                      checked={checked[i]}
                      disabled={!!answer}
                      onChange={(e) => setChecked((c) => c.map((v, j) => (j === i ? e.target.checked : v)))}
                      className="mt-1 size-4 accent-[var(--pen)]"
                    />
                    <span>{r}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <div>
            <p className="text-sm font-semibold">Your verdict</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {([1, 0.5, 0] as AttemptResult[]).map((r) => {
                const active = answer?.result === r;
                return (
                  <button
                    key={r}
                    onClick={() => onAnswer({ result: r, text })}
                    disabled={!!answer && !active}
                    className={`rounded-xl border-2 px-4 py-2 font-medium transition-colors disabled:opacity-40 ${active ? RESULT_ACTIVE[r] : "border-line hover:bg-surface-2"} ${!answer && r === suggested ? "ring-2 ring-pen/40" : ""}`}
                  >
                    {RESULT_LABEL[r]}
                  </button>
                );
              })}
            </div>
            {!answer && <p className="mt-2 text-xs text-ink-faint">Suggestion based on your ticks: {RESULT_LABEL[suggested].toLowerCase()}.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function Results({
  title, questions, answers, subTitles, saved, saveError, backHref, retryHref,
}: {
  title: string;
  questions: QuizQuestion[];
  answers: Record<string, Answer>;
  subTitles: Record<string, string>;
  saved: null | { before: Record<string, number | null>; after: Record<string, number> };
  saveError: string | null;
  backHref: string;
  retryHref: string;
}) {
  const total = questions.reduce((s, q) => s + (answers[q.id]?.result ?? 0), 0);
  const pct = Math.round((total / questions.length) * 100);
  const subs = [...new Set(questions.map((q) => q.subchapterId))];
  const wrong = questions.filter((q) => (answers[q.id]?.result ?? 0) < 1).length;

  return (
    <Shell title={title} backHref={backHref}>
      <section className="mt-8 rounded-2xl border border-line bg-surface p-6 md:p-8">
        <p className="text-sm text-ink-faint">Result</p>
        <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums">
          <span className={pct >= 70 ? "text-green" : pct >= 50 ? "text-amber" : "text-red"}>{pct}%</span>
        </p>
        <p className="mt-2 text-ink-soft">
          {pct >= 85 ? "Excellent. You know this." : pct >= 70 ? "Good work. Go over your mistakes once more." : pct >= 50 ? "On the right track. Reread the material behind your mistakes." : "This module needs more attention. Study it again and practise again tomorrow."}
        </p>

        <h2 className="mt-6 text-sm font-semibold">Mastery updated</h2>
        <ul className="mt-2 space-y-1.5" aria-live="polite">
          {subs.map((id) => {
            const before = saved?.before[id];
            const after = saved?.after[id];
            const diff = after != null && before != null ? after - before : null;
            return (
              <li key={id} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{subTitles[id]}</span>
                <span className="shrink-0 tabular-nums text-ink-soft">
                  {saved ? (
                    <>
                      {before ?? "new"} → <strong className="text-ink">{after}%</strong>
                      {diff !== null && diff !== 0 && <span className={`ml-1.5 ${diff > 0 ? "text-green" : "text-red"}`}>{diff > 0 ? `+${diff}` : diff}</span>}
                    </>
                  ) : saveError ? <span className="text-red">not saved</span> : "saving…"}
                </span>
              </li>
            );
          })}
        </ul>
        {saveError && <p className="mt-3 text-sm text-red">Saving failed: {saveError}. Your result was not recorded.</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={retryHref} className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 font-medium hover:bg-surface-2">
            <RotateCcw className="size-4" aria-hidden /> New round
          </Link>
          {wrong > 0 && (
            <Link href="/toets?scope=smart" className="inline-flex items-center gap-2 rounded-xl bg-pen px-4 py-2 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
              Review your mistakes
            </Link>
          )}
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-medium text-pen hover:bg-pen-soft">Back to overview</Link>
        </div>
      </section>

      <h2 className="mt-8 font-semibold">Your answers</h2>
      <ul className="mt-3 space-y-2">
        {questions.map((q) => {
          const a = answers[q.id];
          const r = a?.result ?? 0;
          return (
            <li key={q.id} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              {r === 1 ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-green" aria-label="Correct" /> : <CircleX className={`mt-0.5 size-5 shrink-0 ${r === 0.5 ? "text-amber" : "text-red"}`} aria-label={RESULT_LABEL[r]} />}
              <div className="min-w-0">
                <p className="text-[0.95rem]">{q.prompt}</p>
                {q.type === "mc" && r < 1 && (
                  <p className="mt-1 text-sm text-ink-soft">
                    Correct answer: {q.options.find((o) => o.id === q.correctOptionId)?.text}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}
