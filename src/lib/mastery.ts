/**
 * Beheersings- en herhalingslogica. Puur (geen I/O), dus bruikbaar in zowel
 * server als client, en makkelijk te testen.
 */
import type {
  AttemptResult,
  Chapter,
  Course,
  Question,
  QuizScope,
  QuizSession,
  Subchapter,
  SubchapterMastery,
  UserProgress,
} from "./schema";

/** Gewicht van de nieuwste poging in het voortschrijdend gemiddelde. */
const ALPHA = 0.35;

export const MASTERY_BANDS = [
  { min: 85, label: "Mastered", tone: "strong" },
  { min: 65, label: "On track", tone: "ok" },
  { min: 40, label: "Shaky", tone: "shaky" },
  { min: 0, label: "Weak", tone: "weak" },
] as const;

export type MasteryTone = (typeof MASTERY_BANDS)[number]["tone"] | "new";

export function masteryBand(m: SubchapterMastery | undefined) {
  if (!m || m.attempts === 0) return { label: "Not practised yet", tone: "new" as MasteryTone };
  const band = MASTERY_BANDS.find((b) => m.score >= b.min)!;
  return { label: band.label, tone: band.tone as MasteryTone };
}

/** Nieuwe score na één poging. Eerste poging telt zwaarder mee. */
export function nextScore(prev: SubchapterMastery | undefined, result: AttemptResult): number {
  const target = result * 100;
  if (!prev || prev.attempts === 0) return Math.round(target * 0.6);
  const alpha = prev.attempts < 3 ? 0.5 : ALPHA;
  return Math.round(prev.score * (1 - alpha) + target * alpha);
}

export const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);

/** Aantal kalenderdagen tussen een tijdstip en nu (lokale tijd): gisteravond = 1. */
export function daysSince(iso: string | null, now = new Date()): number | null {
  if (!iso) return null;
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
}

export const pluralDays = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/**
 * Herhaalinterval in dagen, op basis van beheersing (vereenvoudigde
 * spaced-repetition): hoe beter je het kent, hoe langer je het mag laten liggen.
 */
export function reviewIntervalDays(score: number): number {
  if (score >= 85) return 10;
  if (score >= 65) return 5;
  if (score >= 40) return 2;
  return 1;
}

export function activeSubchapters(course: Course): Subchapter[] {
  return course.chapters
    .filter((c) => !c.archived)
    .sort((a, b) => a.order - b.order)
    .flatMap((c) => c.subchapters.filter((s) => !s.archived).sort((a, b) => a.order - b.order));
}

export function activeChapters(course: Course): Chapter[] {
  return course.chapters
    .filter((c) => !c.archived)
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      ...c,
      subchapters: c.subchapters.filter((s) => !s.archived).sort((a, b) => a.order - b.order),
    }));
}

export function chapterMastery(chapter: Chapter, progress: UserProgress): number {
  const subs = chapter.subchapters.filter((s) => !s.archived);
  if (subs.length === 0) return 0;
  const total = subs.reduce((sum, s) => sum + (progress.mastery[s.id]?.score ?? 0), 0);
  return Math.round(total / subs.length);
}

export function courseMastery(course: Course, progress: UserProgress): number {
  const subs = activeSubchapters(course);
  if (subs.length === 0) return 0;
  return Math.round(subs.reduce((s, x) => s + (progress.mastery[x.id]?.score ?? 0), 0) / subs.length);
}

export interface ReviewAdvice {
  subchapter: Subchapter;
  chapterTitle: string;
  reason: string;
  priority: number;
  mastery?: SubchapterMastery;
}

/** "Vandaag herhalen": wat is achterstallig, zwak, of heeft open fouten? */
export function reviewAdvice(course: Course, progress: UserProgress, now = new Date()): ReviewAdvice[] {
  const chapterTitle = new Map(course.chapters.map((c) => [c.id, c.title]));
  const missesBySub = new Map<string, number>();
  for (const r of progress.reviewQueue) {
    missesBySub.set(r.subchapterId, (missesBySub.get(r.subchapterId) ?? 0) + 1);
  }

  const out: ReviewAdvice[] = [];
  for (const sub of activeSubchapters(course)) {
    const m = progress.mastery[sub.id];
    const misses = missesBySub.get(sub.id) ?? 0;
    const since = daysSince(m?.lastStudiedAt ?? null, now);

    if (!m || m.attempts === 0) continue; // nieuw = "nog te leren", geen herhaling
    const interval = reviewIntervalDays(m.score);
    const overdue = since !== null ? since - interval : 0;

    let priority = 0;
    const reasons: string[] = [];
    if (misses > 0) {
      priority += 20 + misses * 5;
      reasons.push(`${misses} ${misses === 1 ? "question" : "questions"} answered wrong`);
    }
    if (overdue >= 0 && since !== null) {
      priority += 10 + overdue * 3;
      reasons.push(since === 0 ? "due today" : `not practised for ${pluralDays(since)}`);
    }
    if (m.score < 50) {
      priority += (50 - m.score) / 2;
      reasons.push(`mastery ${m.score}%`);
    }
    if (priority > 0) {
      out.push({ subchapter: sub, chapterTitle: chapterTitle.get(sub.chapterId) ?? "", reason: reasons.join(", "), priority, mastery: m });
    }
  }
  return out.sort((a, b) => b.priority - a.priority);
}

export function weakSpots(course: Course, progress: UserProgress, limit = 4) {
  return activeSubchapters(course)
    .map((s) => ({ sub: s, m: progress.mastery[s.id] }))
    .filter((x) => x.m && x.m.attempts > 0 && x.m.score < 65)
    .sort((a, b) => a.m!.score - b.m!.score)
    .slice(0, limit);
}

/** Opeenvolgende studiedagen t/m vandaag (of gisteren). */
export function streak(progress: UserProgress, now = new Date()): number {
  const days = new Set(progress.studyDays);
  let count = 0;
  const d = new Date(now);
  if (!days.has(todayKey(d))) d.setUTCDate(d.getUTCDate() - 1);
  while (days.has(todayKey(d))) {
    count++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return count;
}

/* ------------------------------------------------------------------ */
/* Toetssamenstelling                                                  */
/* ------------------------------------------------------------------ */

export function shuffle<T>(arr: T[], seed = 1): T[] {
  const a = [...arr];
  let s = seed % 2147483647 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Stelt een toets samen. Flashcards zitten niet in toetsen (die hebben hun
 * eigen modus); toetsen bevatten meerkeuze + open vragen.
 */
export function buildQuiz(
  scope: Exclude<QuizScope, "flashcards">,
  targetId: string | null,
  course: Course,
  questions: Question[],
  progress: UserProgress,
  opts: { size?: number; seed?: number } = {},
): Question[] {
  const seed = opts.seed ?? 1;
  const activeIds = new Set(activeSubchapters(course).map((s) => s.id));
  const pool = questions.filter((q) => q.type !== "flashcard" && activeIds.has(q.subchapterId));

  if (scope === "subchapter") {
    return shuffle(pool.filter((q) => q.subchapterId === targetId), seed);
  }
  if (scope === "chapter") {
    const qs = shuffle(pool.filter((q) => q.chapterId === targetId), seed);
    return qs.slice(0, opts.size ?? 12);
  }

  // Slimme mix: eerst eerder fout beantwoorde vragen, dan vragen uit de
  // zwakste subhoofdstukken, aangevuld met niet-geoefende stof.
  const size = opts.size ?? 10;
  const chosen = new Map<string, Question>();
  const byId = new Map(pool.map((q) => [q.id, q]));

  const queue = [...progress.reviewQueue].sort((a, b) => b.missCount - a.missCount);
  for (const r of queue) {
    const q = byId.get(r.questionId);
    if (q && chosen.size < Math.ceil(size * 0.5)) chosen.set(q.id, q);
  }

  const subsByWeakness = activeSubchapters(course)
    .map((s) => ({ id: s.id, score: progress.mastery[s.id]?.score ?? 30 }))
    .sort((a, b) => a.score - b.score);

  for (const { id } of subsByWeakness) {
    if (chosen.size >= size) break;
    const cand = shuffle(pool.filter((q) => q.subchapterId === id && !chosen.has(q.id)), seed);
    for (const q of cand.slice(0, 2)) {
      if (chosen.size < size) chosen.set(q.id, q);
    }
  }
  return shuffle([...chosen.values()], seed);
}

/* ------------------------------------------------------------------ */
/* Voortgang bijwerken                                                 */
/* ------------------------------------------------------------------ */

export interface AnswerInput {
  questionId: string;
  subchapterId: string;
  chapterId: string;
  result: AttemptResult;
}

/** Verwerkt één afgeronde sessie in de voortgang. Puur: retourneert een kopie. */
export function applySession(
  progress: UserProgress,
  session: { scope: QuizScope; targetId: string | null; startedAt: string; answers: AnswerInput[] },
  now = new Date(),
): { progress: UserProgress; session: QuizSession } {
  const nowIso = now.toISOString();
  const next: UserProgress = structuredClone(progress);

  for (const a of session.answers) {
    const prev = next.mastery[a.subchapterId];
    next.mastery[a.subchapterId] = {
      subchapterId: a.subchapterId,
      chapterId: a.chapterId,
      score: nextScore(prev, a.result),
      attempts: (prev?.attempts ?? 0) + 1,
      lastStudiedAt: nowIso,
    };

    const idx = next.reviewQueue.findIndex((r) => r.questionId === a.questionId);
    if (a.result < 1) {
      if (idx >= 0) next.reviewQueue[idx].missCount += 1;
      else next.reviewQueue.push({ questionId: a.questionId, subchapterId: a.subchapterId, addedAt: nowIso, missCount: 1 });
    } else if (idx >= 0) {
      // Goed beantwoord: uit de herhaalrij.
      next.reviewQueue.splice(idx, 1);
    }
  }

  const total = session.answers.reduce((s, a) => s + a.result, 0);
  const quizSession: QuizSession = {
    id: `s-${now.getTime().toString(36)}`,
    scope: session.scope,
    targetId: session.targetId,
    startedAt: session.startedAt,
    completedAt: nowIso,
    answers: session.answers.map(({ questionId, subchapterId, result }) => ({ questionId, subchapterId, result })),
    scorePct: session.answers.length ? Math.round((total / session.answers.length) * 100) : 0,
  };
  next.sessions.push(quizSession);
  const day = todayKey(now);
  if (!next.studyDays.includes(day)) next.studyDays.push(day);
  next.lastStudiedAt = nowIso;
  return { progress: next, session: quizSession };
}

/** Kleurtoon voor een losse score (bv. hoofdstukgemiddelde). */
export function toneForScore(score: number, practiced = true): MasteryTone {
  if (!practiced) return "new";
  return MASTERY_BANDS.find((b) => score >= b.min)!.tone;
}
