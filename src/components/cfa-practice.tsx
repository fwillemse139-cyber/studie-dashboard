"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CircleCheck, CircleX, RotateCcw, X } from "lucide-react";
import type { CfaQuestion } from "@/lib/cfa";

type Confidence = 1 | 2 | 3;
type ErrorType = "concept" | "calculation" | "reading" | "formula" | "other";
type Answer = { selected: string; confidence: Confidence; correct: boolean; errorType: ErrorType | null };
type SaveState = "idle" | "saving" | "saved" | "error";

const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: 1, label: "Gok" },
  { value: 2, label: "Twijfel" },
  { value: 3, label: "Zeker" },
];

const ERRORS: { value: ErrorType; label: string }[] = [
  { value: "concept", label: "Begrip" },
  { value: "calculation", label: "Rekenfout" },
  { value: "formula", label: "Formule" },
  { value: "reading", label: "Verkeerd gelezen" },
  { value: "other", label: "Anders" },
];

export function CfaPractice({ title, questions, retryHref }: { title: string; questions: CfaQuestion[]; retryHref: string }) {
  // Vragen vastzetten bij de start: een refresh mag de lopende ronde niet wijzigen.
  const [round] = useState(questions);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [save, setSave] = useState<Record<string, SaveState>>({});

  const q = round[index];
  const answer = q ? answers[q.id] : undefined;
  const finished = index >= round.length;

  if (round.length === 0) {
    return (
      <Shell title={title}>
        <p className="mt-8 text-ink-soft">Voor deze selectie zijn nog geen vragen.</p>
      </Shell>
    );
  }
  if (finished) return <Results title={title} round={round} answers={answers} save={save} retryHref={retryHref} />;

  function confirm(confidence: Confidence) {
    if (!picked) return;
    setAnswers((a) => ({ ...a, [q.id]: { selected: picked, confidence, correct: picked === q.correct, errorType: null } }));
  }

  async function next() {
    const a = answers[q.id];
    setSave((s) => ({ ...s, [q.id]: "saving" }));
    setIndex((i) => i + 1);
    setPicked(null);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: q.id, selected: a.selected, confidence: a.confidence, errorType: a.errorType }),
      });
      if (!res.ok) throw new Error(res.statusText);
      setSave((s) => ({ ...s, [q.id]: "saved" }));
    } catch {
      setSave((s) => ({ ...s, [q.id]: "error" }));
    }
  }

  return (
    <Shell title={title}>
      <div className="mt-6 flex items-center gap-3 text-sm text-ink-faint">
        <span className="tabular-nums">Vraag {index + 1} van {round.length}</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-pen transition-[width] duration-300" style={{ width: `${(index / round.length) * 100}%` }} />
        </div>
      </div>

      <section key={q.id} className="mt-6 rounded-2xl border border-line bg-surface p-6 md:p-8" aria-live="polite">
        <p className="text-sm text-ink-faint">
          {q.losCode ?? q.moduleId} · {"●".repeat(q.difficulty)}
          <span className="sr-only">moeilijkheid {q.difficulty} van 3</span>
        </p>
        <h2 className="mt-2 font-serif text-xl leading-snug md:text-2xl">{q.text}</h2>

        <ul className="mt-6 space-y-2.5">
          {q.options.map((o) => {
            const done = !!answer;
            const isCorrect = o.key === q.correct;
            const isChosen = (answer?.selected ?? picked) === o.key;
            const state = !done ? (isChosen ? "picked" : "idle") : isCorrect ? "correct" : isChosen ? "wrong" : "muted";
            const cls = {
              idle: "border-line hover:border-pen hover:bg-pen-soft/50",
              picked: "border-pen bg-pen-soft",
              correct: "border-green bg-green-soft",
              wrong: "border-red bg-red-soft",
              muted: "border-line opacity-75",
            }[state];
            return (
              <li key={o.key}>
                <button
                  onClick={() => !done && setPicked(o.key)}
                  disabled={done}
                  aria-pressed={!done ? isChosen : undefined}
                  className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${cls}`}
                >
                  <span
                    className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${state === "correct" ? "bg-green text-white" : state === "wrong" ? "bg-red text-white" : state === "picked" ? "bg-pen text-white dark:text-[#10172a]" : "bg-surface-2 text-ink-soft"}`}
                  >
                    {state === "correct" ? <Check className="size-4" /> : state === "wrong" ? <X className="size-4" /> : o.key}
                  </span>
                  <span className="flex-1">
                    <span className="block">{o.text}</span>
                    {done && o.why && <span className="mt-1.5 block text-sm leading-relaxed text-ink-soft">{o.why}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {!answer && picked && (
          <div className="mt-5">
            <p className="text-sm font-semibold">Hoe zeker ben je?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CONFIDENCE.map((c) => (
                <button key={c.value} onClick={() => confirm(c.value)} className="rounded-xl border-2 border-line px-4 py-2 font-medium hover:border-pen hover:bg-pen-soft/50">
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {answer && (
          <div className="mt-6 space-y-4">
            <p className={`text-sm font-medium ${answer.correct ? "text-green" : "text-red"}`}>
              {answer.correct
                ? answer.confidence === 1
                  ? "Goed, maar gegokt. Deze komt nog eens terug."
                  : "Goed beantwoord."
                : answer.confidence === 3
                  ? "Fout terwijl je zeker was: dit is een belangrijke om te herhalen."
                  : "Niet goed. Deze vraag komt in je volgende ronde als eerste terug."}
            </p>
            <div className="rounded-xl bg-surface-2 p-4">
              <p className="text-sm font-semibold">Uitleg</p>
              <p className="mt-1.5 leading-relaxed">{q.explanation}</p>
              {q.losSummary && (
                <p className="mt-3 text-sm text-ink-soft">
                  Leerdoel {q.losCode}: {q.losSummary}
                </p>
              )}
            </div>
            {!answer.correct && (
              <fieldset>
                <legend className="text-sm font-semibold">Waar ging het mis? (optioneel)</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ERRORS.map((e) => {
                    const active = answer.errorType === e.value;
                    return (
                      <button
                        key={e.value}
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: { ...answer, errorType: active ? null : e.value } }))}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1 text-sm ${active ? "border-pen bg-pen-soft font-medium text-pen" : "border-line hover:bg-surface-2"}`}
                      >
                        {e.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </div>
        )}
      </section>

      {answer && (
        <div className="mt-5 flex justify-end">
          <NextButton onClick={next} last={index === round.length - 1} />
        </div>
      )}
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink-faint">CFA-oefenvragen</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        </div>
        <Link href="/oefenen" className="rounded-lg p-2 text-ink-faint hover:bg-surface-2 hover:text-ink" aria-label="Ronde stoppen">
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
      {last ? "Bekijk resultaat" : "Volgende vraag"} <ArrowRight className="size-4" aria-hidden />
    </button>
  );
}

function Results({
  title, round, answers, save, retryHref,
}: {
  title: string;
  round: CfaQuestion[];
  answers: Record<string, Answer>;
  save: Record<string, SaveState>;
  retryHref: string;
}) {
  const correct = round.filter((q) => answers[q.id]?.correct).length;
  const pct = Math.round((correct / round.length) * 100);
  const failed = round.filter((q) => save[q.id] === "error").length;
  const pending = round.some((q) => save[q.id] === "saving");
  const lucky = round.filter((q) => answers[q.id]?.correct && answers[q.id]?.confidence === 1).length;

  return (
    <Shell title={title}>
      <section className="mt-8 rounded-2xl border border-line bg-surface p-6 md:p-8">
        <p className="text-sm text-ink-faint">Resultaat</p>
        <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums">
          <span className={pct >= 70 ? "text-green" : pct >= 50 ? "text-amber" : "text-red"}>{pct}%</span>
          <span className="ml-3 text-lg font-normal text-ink-soft">
            {correct} van {round.length} goed
          </span>
        </p>
        <p className="mt-2 text-ink-soft">
          {pct >= 70 ? "Op examenniveau (rond 70% is een veilige marge)." : "Nog onder examenniveau. Lees de uitleg bij je fouten en doe morgen een nieuwe ronde."}
          {lucky > 0 && ` ${lucky} goed ${lucky === 1 ? "antwoord was" : "antwoorden waren"} gegokt.`}
        </p>
        <p className="mt-3 text-sm" aria-live="polite">
          {pending ? (
            <span className="text-ink-faint">Opslaan…</span>
          ) : failed > 0 ? (
            <span className="text-red">{failed} {failed === 1 ? "antwoord is" : "antwoorden zijn"} niet opgeslagen.</span>
          ) : (
            <span className="text-ink-faint">Alle antwoorden zijn opgeslagen.</span>
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={retryHref} className="inline-flex items-center gap-2 rounded-xl bg-pen px-4 py-2 font-medium text-white hover:brightness-110 dark:text-[#10172a]">
            <RotateCcw className="size-4" aria-hidden /> Nieuwe ronde
          </Link>
          <Link href="/oefenen" className="inline-flex items-center gap-2 rounded-xl px-4 py-2 font-medium text-pen hover:bg-pen-soft">
            Ander onderwerp
          </Link>
        </div>
      </section>

      <h2 className="mt-8 font-semibold">Je antwoorden</h2>
      <ul className="mt-3 space-y-2">
        {round.map((q) => {
          const a = answers[q.id];
          return (
            <li key={q.id} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              {a?.correct ? (
                <CircleCheck className="mt-0.5 size-5 shrink-0 text-green" aria-label="Goed" />
              ) : (
                <CircleX className="mt-0.5 size-5 shrink-0 text-red" aria-label="Fout" />
              )}
              <div className="min-w-0">
                <p className="text-[0.95rem]">{q.text}</p>
                {!a?.correct && (
                  <p className="mt-1 text-sm text-ink-soft">
                    Juist antwoord: {q.correct}. {q.options.find((o) => o.key === q.correct)?.text}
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
