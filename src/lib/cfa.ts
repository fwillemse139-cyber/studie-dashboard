/**
 * CFA-oefenvragen uit Supabase (tabellen chapters, modules, los, questions,
 * attempts). Alles loopt via de sessie van de ingelogde gebruiker, dus RLS
 * bepaalt wat zichtbaar is: lesstof voor iedereen, pogingen alleen van jezelf.
 */
import { connection } from "next/server";
import { z } from "zod";
import { isHosted } from "./supabase/config";
import { createClient, getUser } from "./supabase/server";

export const OptionSchema = z.object({ key: z.string(), text: z.string(), why: z.string().optional() });

export interface CfaQuestion {
  id: string;
  moduleId: string;
  losCode: string | null;
  losSummary: string | null;
  difficulty: number;
  text: string;
  options: z.infer<typeof OptionSchema>[];
  correct: string;
  explanation: string;
}

export interface CatalogModule {
  id: string;
  title: string;
  questions: number;
  answered: number;
  correct: number;
}

export interface CatalogChapter {
  id: string;
  title: string;
  weight: number | null;
  modules: CatalogModule[];
}

export type Scope = { kind: "all" } | { kind: "chapter"; id: string } | { kind: "module"; id: string };

export class CfaUnavailableError extends Error {}

async function session() {
  await connection();
  if (!isHosted()) throw new CfaUnavailableError("CFA-oefenvragen werken alleen in de online versie (Supabase).");
  const user = await getUser();
  if (!user) throw new CfaUnavailableError("Niet ingelogd");
  return { user, supabase: await createClient() };
}

/** Hoofdstukken met modules waarvoor vragen bestaan, plus je eigen score per module. */
export async function loadCatalog(): Promise<CatalogChapter[]> {
  const { supabase } = await session();
  const [ch, mod, qs, att] = await Promise.all([
    supabase.from("chapters").select("id,title,exam_weight,sort_order").order("sort_order"),
    supabase.from("modules").select("id,chapter_id,title,sort_order").order("sort_order"),
    supabase.from("questions").select("id,module_id"),
    supabase.from("attempts").select("question_id,correct,answered_at").order("answered_at", { ascending: false }),
  ]);
  for (const r of [ch, mod, qs, att]) if (r.error) throw new Error(`CFA-data laden mislukt: ${r.error.message}`);

  const qModule = new Map(qs.data!.map((q) => [q.id as string, q.module_id as string]));
  const count = new Map<string, number>();
  for (const m of qModule.values()) count.set(m, (count.get(m) ?? 0) + 1);

  // Alleen de laatste poging per vraag telt mee.
  const latest = new Map<string, boolean>();
  for (const a of att.data!) if (!latest.has(a.question_id)) latest.set(a.question_id, a.correct);
  const answered = new Map<string, { n: number; ok: number }>();
  for (const [qid, ok] of latest) {
    const m = qModule.get(qid);
    if (!m) continue;
    const s = answered.get(m) ?? { n: 0, ok: 0 };
    s.n += 1;
    s.ok += ok ? 1 : 0;
    answered.set(m, s);
  }

  return ch
    .data!.map((c) => ({
      id: c.id,
      title: c.title,
      weight: c.exam_weight,
      modules: mod
        .data!.filter((m) => m.chapter_id === c.id && count.has(m.id))
        .map((m) => ({
          id: m.id,
          title: m.title,
          questions: count.get(m.id)!,
          answered: answered.get(m.id)?.n ?? 0,
          correct: answered.get(m.id)?.ok ?? 0,
        })),
    }))
    .filter((c) => c.modules.length > 0);
}

/** Titel van de selectie, of null als die niet bestaat. */
export async function scopeTitle(scope: Scope): Promise<string | null> {
  if (scope.kind === "all") return "Alle CFA-vragen";
  const { supabase } = await session();
  const table = scope.kind === "chapter" ? "chapters" : "modules";
  const { data } = await supabase.from(table).select("title").eq("id", scope.id).maybeSingle();
  return data?.title ?? null;
}

/**
 * Een ronde vragen: eerst vragen die je de laatste keer fout had, dan nieuwe,
 * dan de rest. Binnen elke groep willekeurig (seed per verzoek).
 */
export async function loadRound(scope: Scope, seed: number, size = 10): Promise<CfaQuestion[]> {
  const { supabase } = await session();
  let query = supabase
    .from("questions")
    .select("id,module_id,los_code,difficulty,question_text,options,correct_answer,explanation,modules!inner(chapter_id),los(summary)");
  if (scope.kind === "module") query = query.eq("module_id", scope.id);
  if (scope.kind === "chapter") query = query.eq("modules.chapter_id", scope.id);
  const { data, error } = await query;
  if (error) throw new Error(`Vragen laden mislukt: ${error.message}`);
  if (!data.length) return [];

  const ids = data.map((q) => q.id);
  const { data: att, error: attError } = await supabase
    .from("attempts")
    .select("question_id,correct,answered_at")
    .in("question_id", ids)
    .order("answered_at", { ascending: false });
  if (attError) throw new Error(`Pogingen laden mislukt: ${attError.message}`);
  const latest = new Map<string, boolean>();
  for (const a of att) if (!latest.has(a.question_id)) latest.set(a.question_id, a.correct);

  const rand = mulberry32(seed);
  const rank = (id: string) => (latest.get(id) === false ? 0 : latest.has(id) ? 2 : 1);
  return data
    .map((q) => ({ q, r: rank(q.id), k: rand() }))
    .sort((a, b) => a.r - b.r || a.k - b.k)
    .slice(0, size)
    .map(({ q }) => {
      const los = Array.isArray(q.los) ? q.los[0] : q.los;
      return {
        id: q.id,
        moduleId: q.module_id,
        losCode: q.los_code,
        losSummary: (los as { summary?: string } | null)?.summary ?? null,
        difficulty: q.difficulty,
        text: q.question_text,
        options: z.array(OptionSchema).parse(q.options),
        correct: q.correct_answer,
        explanation: q.explanation,
      };
    });
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ERROR_TYPES = ["concept", "calculation", "reading", "formula", "other"] as const;
export const AttemptBodySchema = z.object({
  questionId: z.string().min(1),
  selected: z.string().min(1),
  confidence: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  errorType: z.enum(ERROR_TYPES).nullable().optional(),
});

/** Slaat één antwoord op. Of het goed is, bepaalt de server, niet de browser. */
export async function recordAttempt(body: z.infer<typeof AttemptBodySchema>) {
  const { user, supabase } = await session();
  const { data: q, error } = await supabase.from("questions").select("id,los_code,correct_answer").eq("id", body.questionId).maybeSingle();
  if (error) throw new Error(`Vraag ophalen mislukt: ${error.message}`);
  if (!q) return null;
  const correct = body.selected === q.correct_answer;
  const { error: insertError } = await supabase.from("attempts").insert({
    user_id: user.id,
    question_id: q.id,
    los_code: q.los_code,
    correct,
    confidence: body.confidence,
    error_type: correct ? null : (body.errorType ?? null),
  });
  if (insertError) throw new Error(`Antwoord opslaan mislukt: ${insertError.message}`);
  return { correct };
}
