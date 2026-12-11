"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import type { Guide } from "@/lib/study";
import { RichText } from "./rich-text";

type CheckItem = Guide["checks"][number];

/** Original self-check questions: answer first, then see the reasoning. */
export function CheckQuestions({ checks }: { checks: CheckItem[] }) {
  return (
    <ol className="space-y-5">
      {checks.map((c, i) => (
        <CheckQuestion key={i} n={i + 1} item={c} />
      ))}
    </ol>
  );
}

function CheckQuestion({ n, item }: { n: number; item: CheckItem }) {
  const [picked, setPicked] = useState<string | null>(null);
  const done = picked !== null;
  const correct = picked === item.answer;

  return (
    <li className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <p className="text-sm text-ink-faint">
        Question {n}
        {item.objective && <span> · objective {item.objective}</span>}
      </p>
      <p className="mt-1 font-medium leading-relaxed">
        <RichText text={item.question} />
      </p>
      <div className="mt-3 grid gap-2" role="group" aria-label={`Answer options for question ${n}`}>
        {item.options.map((o) => {
          const isAnswer = o.key === item.answer;
          const isPicked = picked === o.key;
          const state = !done ? "idle" : isAnswer ? "correct" : isPicked ? "wrong" : "muted";
          const cls = {
            idle: "border-line hover:border-pen hover:bg-pen-soft/50",
            correct: "border-green bg-green-soft",
            wrong: "border-red bg-red-soft",
            muted: "border-line opacity-70",
          }[state];
          return (
            <button
              key={o.key}
              type="button"
              disabled={done}
              onClick={() => setPicked(o.key)}
              className={`flex items-start gap-3 rounded-lg border-2 px-3.5 py-2.5 text-left transition-colors ${cls}`}
            >
              <span
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${state === "correct" ? "bg-green text-white" : state === "wrong" ? "bg-red text-white" : "bg-surface-2 text-ink-soft"}`}
                aria-hidden
              >
                {state === "correct" ? <Check className="size-4" /> : state === "wrong" ? <X className="size-4" /> : o.key}
              </span>
              <span className="flex-1">
                <RichText text={o.text} />
              </span>
              {state === "correct" && <span className="sr-only">(correct answer)</span>}
              {state === "wrong" && <span className="sr-only">(your answer, incorrect)</span>}
            </button>
          );
        })}
      </div>
      {done && (
        <div className="mt-3 rounded-lg bg-surface-2 px-4 py-3 text-[0.95rem] leading-relaxed" aria-live="polite">
          <p className={`font-semibold ${correct ? "text-green" : "text-red"}`}>
            {correct ? "Correct." : `Not quite. The answer is ${item.answer}.`}
          </p>
          <p className="mt-1">
            <RichText text={item.reasoning} />
          </p>
          <button type="button" onClick={() => setPicked(null)} className="mt-2 text-sm font-medium text-pen hover:underline">
            Try again
          </button>
        </div>
      )}
    </li>
  );
}
