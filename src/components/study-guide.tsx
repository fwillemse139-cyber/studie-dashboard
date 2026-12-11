import { AlertTriangle, CalendarClock, Calculator, Lightbulb, ListChecks, PenLine, Sigma } from "lucide-react";
import type { Guide, Objective } from "@/lib/study";
import { CheckQuestions } from "./check-questions";
import { Math } from "./math";
import { RichText } from "./rich-text";

export function Objectives({ objectives }: { objectives: Objective[] }) {
  return (
    <ol className="space-y-2.5">
      {objectives.map((o) => (
        <li key={o.code} className="flex gap-3">
          <span className="mt-0.5 shrink-0 self-start rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-ink-soft" aria-label={`Objective ${o.code}`}>{o.code.split(".").pop()}</span>
          <span className="leading-relaxed">{o.text}</span>
        </li>
      ))}
    </ol>
  );
}

function Section({ id, icon: Icon, title, children }: { id: string; icon: typeof Lightbulb; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <h3 id={`${id}-title`} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <Icon className="size-5 text-pen" aria-hidden />
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** The study guide: original explanation, formulas, worked example, checks, mistakes, review. */
export function StudyGuide({ guide }: { guide: Guide }) {
  return (
    <div className="space-y-10">
      <Section id="explanation" icon={Lightbulb} title="Explanation">
        <div className="prose-lesson space-y-4">
          {guide.overview.map((p, i) => (
            <p key={i}>
              <RichText text={p} />
            </p>
          ))}
        </div>
      </Section>

      {guide.formulas.length > 0 && (
        <Section id="formulas" icon={Sigma} title="Key formulas">
          <div className="space-y-4">
            {guide.formulas.map((f) => (
              <div key={f.name} className="rounded-xl border border-line bg-surface p-4 md:p-5">
                <p className="font-semibold">{f.name}</p>
                <div className="mt-2">
                  <Math tex={f.tex} display label={f.name} />
                </div>
                {f.symbols.length > 0 && (
                  <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[0.95rem]">
                    {f.symbols.map((s) => (
                      <div key={s.tex} className="contents">
                        <dt className="text-right">
                          <Math tex={s.tex} />
                        </dt>
                        <dd className="text-ink-soft">{s.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {f.note && (
                  <p className="mt-3 text-sm text-ink-soft">
                    <RichText text={f.note} />
                  </p>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {guide.example && (
        <Section id="example" icon={Calculator} title="Worked example">
          <div className="rounded-xl border border-line bg-surface p-4 md:p-5">
            <p className="font-semibold">{guide.example.title}</p>
            <p className="mt-2 leading-relaxed">
              <RichText text={guide.example.problem} />
            </p>
            <ol className="mt-4 space-y-3 border-t border-line pt-4">
              {guide.example.steps.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-pen-soft text-sm font-semibold text-pen" aria-hidden>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="leading-relaxed">
                      <span className="sr-only">Step {i + 1}: </span>
                      <RichText text={s.text} />
                    </p>
                    {s.tex && <Math tex={s.tex} display />}
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg bg-green-soft px-4 py-2.5 font-medium">
              <RichText text={guide.example.answer} />
            </p>
          </div>
        </Section>
      )}

      {guide.checks.length > 0 && (
        <Section id="check" icon={ListChecks} title="Check yourself">
          <p className="mb-4 text-sm text-ink-soft">Original questions written for this guide. Commit to an answer before you look at the reasoning.</p>
          <CheckQuestions checks={guide.checks} />
        </Section>
      )}

      {guide.mistakes.length > 0 && (
        <Section id="mistakes" icon={AlertTriangle} title="Common mistakes">
          <ul className="space-y-2.5">
            {guide.mistakes.map((m, i) => (
              <li key={i} className="flex gap-3 rounded-lg border border-red/25 bg-red-soft/60 px-4 py-2.5 leading-relaxed">
                <PenLine className="mt-1 size-4 shrink-0 text-red" aria-hidden />
                <span>
                  <RichText text={m} />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {guide.review.length > 0 && (
        <Section id="review" icon={CalendarClock} title="Review plan">
          <ul className="list-disc space-y-2 pl-6 leading-relaxed marker:text-ink-faint">
            {guide.review.map((r, i) => (
              <li key={i}>
                <RichText text={r} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
