import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Shuffle } from "lucide-react";
import { CfaPractice } from "@/components/cfa-practice";
import { PageSkeleton } from "@/components/page-skeleton";
import { CfaUnavailableError, loadCatalog, loadRound, scopeTitle, type CatalogChapter, type Scope } from "@/lib/cfa";
import { requestSeed } from "@/lib/request-data";

export const metadata = { title: "CFA-oefenvragen" };

type SP = Promise<{ hoofdstuk?: string; module?: string; alles?: string; r?: string }>;

export default function OefenenPage({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OefenenContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OefenenContent({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const scope: Scope | null = sp.module
    ? { kind: "module", id: sp.module }
    : sp.hoofdstuk
      ? { kind: "chapter", id: sp.hoofdstuk }
      : sp.alles !== undefined
        ? { kind: "all" }
        : null;

  const view = await resolve(scope, sp.r);
  if (view.kind === "unavailable") return <Unavailable message={view.message} />;
  if (view.kind === "picker") return <Picker chapters={view.chapters} />;
  return <CfaPractice key={`${view.base}-${view.seed}`} title={view.title} questions={view.questions} retryHref={`/oefenen?${view.base}&r=${view.seed + 1}`} />;
}

/** Alle data ophalen vóór het renderen, zodat fouten hier netjes afgevangen worden. */
async function resolve(scope: Scope | null, r: string | undefined) {
  try {
    if (!scope) return { kind: "picker" as const, chapters: await loadCatalog() };
    const title = await scopeTitle(scope);
    if (!title) notFound();
    const seed = Number(r) || (await requestSeed());
    const questions = await loadRound(scope, seed);
    const base = scope.kind === "all" ? "alles" : scope.kind === "chapter" ? `hoofdstuk=${scope.id}` : `module=${scope.id}`;
    return { kind: "round" as const, title, seed, questions, base };
  } catch (e) {
    if (e instanceof CfaUnavailableError) return { kind: "unavailable" as const, message: e.message };
    throw e;
  }
}

function Picker({ chapters }: { chapters: CatalogChapter[] }) {
  const total = chapters.reduce((s, c) => s + c.modules.reduce((t, m) => t + m.questions, 0), 0);
  return (
    <div className="mx-auto max-w-4xl px-5 py-8 lg:px-10 lg:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">CFA-oefenvragen</h1>
      <p className="mt-2 text-ink-soft">
        Vragen in examenstijl, gekoppeld aan de leerdoelen uit je notities. Vragen die je fout had komen als eerste terug.
      </p>

      {total === 0 ? (
        <p className="mt-8 text-ink-soft">Er staan nog geen CFA-vragen klaar.</p>
      ) : (
        <>
          <Link href="/oefenen?alles" className="group mt-6 flex items-center gap-4 rounded-2xl border-2 border-pen/30 bg-pen-soft p-5 hover:border-pen">
            <Shuffle className="size-6 shrink-0 text-pen" aria-hidden />
            <div className="flex-1">
              <p className="font-semibold">Gemengde ronde</p>
              <p className="text-sm text-ink-soft">Maximaal 10 vragen uit alle onderwerpen ({total} beschikbaar).</p>
            </div>
            <ArrowRight className="size-5 text-pen" aria-hidden />
          </Link>

          {chapters.map((ch) => (
            <section key={ch.id} className="mt-8">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-lg font-semibold tracking-tight">
                  {ch.title}
                  {ch.weight ? <span className="ml-2 text-sm font-normal text-ink-faint">{ch.weight}% van het examen</span> : null}
                </h2>
                <Link href={`/oefenen?hoofdstuk=${ch.id}`} className="text-sm font-medium text-pen hover:underline">
                  Heel hoofdstuk
                </Link>
              </div>
              <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
                {ch.modules.map((m) => (
                  <li key={m.id}>
                    <Link href={`/oefenen?module=${m.id}`} className="group flex items-center gap-3 px-5 py-3.5">
                      <span className="min-w-0 flex-1 truncate font-medium group-hover:text-pen">{m.title}</span>
                      <span className="hidden text-sm text-ink-faint sm:inline">{m.questions} {m.questions === 1 ? "vraag" : "vragen"}</span>
                      <ScorePill answered={m.answered} correct={m.correct} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

function ScorePill({ answered, correct }: { answered: number; correct: number }) {
  if (answered === 0) {
    return <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-ink-faint">Nieuw</span>;
  }
  const pct = Math.round((correct / answered) * 100);
  const cls = pct >= 70 ? "bg-green-soft text-green" : pct >= 50 ? "bg-amber-soft text-amber" : "bg-red-soft text-red";
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${cls}`}>
      {correct}/{answered} goed
    </span>
  );
}

function Unavailable({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">CFA-oefenvragen</h1>
      <p className="mt-4 text-ink-soft">{message}</p>
    </div>
  );
}
