/**
 * Schrijft de mock-dataset naar data/. Draai met: npm run seed
 *
 * Gebruik `npm run seed -- --keep-progress` om alleen cursus en vragen te
 * vernieuwen en je bestaande voortgang te laten staan.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { subchapterHash } from "../src/lib/merge";
import {
  emptySyncState,
  writeCourse,
  writeProgress,
  writeQuestions,
  writeSyncState,
} from "../src/lib/data";
import { TheoryBlockSchema, type Course, type Question, type Subchapter, type UserProgress } from "../src/lib/schema";
import { CHAPTERS, COURSE_META, PHOTO_NOTES } from "./seed-content";

const keepProgress = process.argv.includes("--keep-progress");
const now = new Date();
const daysAgo = (n: number, hour = 19) => {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};

function sha(file: string) {
  return existsSync(file) ? createHash("sha256").update(readFileSync(file)).digest("hex") : "pending";
}

const questions: Question[] = [];

const course: Course = {
  ...COURSE_META,
  schemaVersion: 1,
  lastSyncedAt: null,
  chapters: CHAPTERS.map((ch, ci) => ({
    id: ch.id,
    title: ch.title,
    order: ci,
    summary: ch.summary,
    source: { kind: "manual", note: "mock-dataset" },
    archived: false,
    subchapters: ch.subs.map((s, si): Subchapter => {
      const blocks = TheoryBlockSchema.array().parse(s.blocks);
      const sources: Subchapter["sources"] = [{ kind: "manual", note: "mock-dataset" }];
      if (s.photo) {
        const note = PHOTO_NOTES[s.photo];
        blocks.push({ type: "photoNote", file: s.photo, ...note });
        sources.push({ kind: "photo", file: s.photo, sha256: sha(s.photo) });
      }
      const contentHash = subchapterHash({ title: s.title, summary: s.summary, blocks, keyTerms: s.keyTerms });

      const counters = { mc: 0, open: 0, flashcard: 0 };
      for (const q of s.questions) {
        const n = ++counters[q.type];
        const base = {
          id: `${s.id}-${q.type === "flashcard" ? "fc" : q.type}-${n}`,
          chapterId: ch.id,
          subchapterId: s.id,
          generatedFromHash: contentHash,
          origin: "mock" as const,
        };
        if (q.type === "mc") {
          const options = q.options.map((o, i) => ({ id: String.fromCharCode(97 + i), text: o.text, explanation: o.explanation }));
          const correct = q.options.findIndex((o) => o.correct);
          if (correct < 0) throw new Error(`Geen juist antwoord bij ${base.id}`);
          questions.push({ ...base, type: "mc", difficulty: q.difficulty ?? "gemiddeld", prompt: q.prompt, options, correctOptionId: options[correct].id });
        } else if (q.type === "open") {
          questions.push({ ...base, type: "open", difficulty: q.difficulty ?? "gemiddeld", prompt: q.prompt, modelAnswer: q.modelAnswer, rubric: q.rubric });
        } else {
          questions.push({ ...base, type: "flashcard", difficulty: "basis", front: q.front, back: q.back });
        }
      }

      return {
        id: s.id, chapterId: ch.id, title: s.title, order: si, summary: s.summary,
        blocks, keyTerms: s.keyTerms, sources, contentHash, updatedAt: daysAgo(14), archived: false,
      };
    }),
  })),
};

/** Geloofwaardige studiegeschiedenis zodat het dashboard direct iets laat zien. */
const m = (subchapterId: string, chapterId: string, score: number, attempts: number, d: number) => ({
  subchapterId, chapterId, score, attempts, lastStudiedAt: daysAgo(d),
});

const progress: UserProgress = {
  schemaVersion: 1,
  mastery: {
    "pestel-analyse": m("pestel-analyse", "externe-analyse", 84, 6, 3),
    vijfkrachtenmodel: m("vijfkrachtenmodel", "externe-analyse", 46, 5, 6),
    "kansen-en-bedreigingen": m("kansen-en-bedreigingen", "externe-analyse", 71, 3, 1),
    waardeketen: m("waardeketen", "interne-analyse-en-strategiekeuze", 33, 3, 2),
    "swot-en-confrontatiematrix": m("swot-en-confrontatiematrix", "interne-analyse-en-strategiekeuze", 62, 2, 8),
  },
  sessions: [
    { id: "s-seed1", scope: "chapter", targetId: "externe-analyse", startedAt: daysAgo(6, 18), completedAt: daysAgo(6), scorePct: 58,
      answers: [
        { questionId: "vijfkrachtenmodel-mc-2", subchapterId: "vijfkrachtenmodel", result: 0 },
        { questionId: "pestel-analyse-mc-1", subchapterId: "pestel-analyse", result: 1 },
        { questionId: "vijfkrachtenmodel-open-1", subchapterId: "vijfkrachtenmodel", result: 0.5 },
      ] },
    { id: "s-seed2", scope: "subchapter", targetId: "waardeketen", startedAt: daysAgo(2, 18), completedAt: daysAgo(2), scorePct: 33,
      answers: [
        { questionId: "waardeketen-mc-1", subchapterId: "waardeketen", result: 0 },
        { questionId: "waardeketen-mc-2", subchapterId: "waardeketen", result: 1 },
        { questionId: "waardeketen-open-1", subchapterId: "waardeketen", result: 0 },
      ] },
    { id: "s-seed3", scope: "subchapter", targetId: "kansen-en-bedreigingen", startedAt: daysAgo(1, 18), completedAt: daysAgo(1), scorePct: 83,
      answers: [
        { questionId: "kansen-en-bedreigingen-mc-1", subchapterId: "kansen-en-bedreigingen", result: 1 },
        { questionId: "kansen-en-bedreigingen-mc-2", subchapterId: "kansen-en-bedreigingen", result: 1 },
        { questionId: "kansen-en-bedreigingen-open-1", subchapterId: "kansen-en-bedreigingen", result: 0.5 },
      ] },
  ],
  reviewQueue: [
    { questionId: "vijfkrachtenmodel-mc-2", subchapterId: "vijfkrachtenmodel", addedAt: daysAgo(6), missCount: 2 },
    { questionId: "waardeketen-mc-1", subchapterId: "waardeketen", addedAt: daysAgo(2), missCount: 1 },
    { questionId: "waardeketen-open-1", subchapterId: "waardeketen", addedAt: daysAgo(2), missCount: 1 },
  ],
  studyDays: [daysAgo(8), daysAgo(6), daysAgo(3), daysAgo(2), daysAgo(1)].map((d) => d.slice(0, 10)),
  lastStudiedAt: daysAgo(1),
};

async function main() {
  await writeCourse(course);
  await writeQuestions({ schemaVersion: 1, questions });
  if (!keepProgress) {
    await writeProgress(progress);
    await writeSyncState(emptySyncState());
  }
  const subs = course.chapters.flatMap((c) => c.subchapters).length;
  console.log(`Mock-data geschreven: ${course.chapters.length} hoofdstukken, ${subs} subhoofdstukken, ${questions.length} vragen${keepProgress ? " (voortgang behouden)" : ""}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
