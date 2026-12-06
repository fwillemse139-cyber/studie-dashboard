/**
 * Lees/schrijf-laag voor `data/`. Alleen server-side (route handlers,
 * server components en scripts/sync.ts) importeren.
 *
 * Schrijven gebeurt atomair (tmp-bestand + rename) zodat een afgebroken sync
 * of gelijktijdige request nooit een half geschreven JSON achterlaat.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type { z } from "zod";
import {
  CourseSchema,
  QuestionBankSchema,
  SyncStateSchema,
  UserProgressSchema,
  type Course,
  type QuestionBank,
  type SyncState,
  type UserProgress,
} from "./schema";

export const DATA_DIR = path.join(process.cwd(), "data");

export const FILES = {
  course: path.join(DATA_DIR, "course.json"),
  questions: path.join(DATA_DIR, "questions.json"),
  progress: path.join(DATA_DIR, "progress.json"),
  syncState: path.join(DATA_DIR, "sync-state.json"),
} as const;

async function readJson<S extends z.ZodTypeAny>(
  file: string,
  schema: S,
  fallback?: z.infer<S>,
): Promise<z.infer<S>> {
  let raw: string;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch (err) {
    if (fallback !== undefined && (err as NodeJS.ErrnoException).code === "ENOENT") {
      return fallback;
    }
    throw err;
  }
  const parsed = schema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    throw new Error(
      `Ongeldig databestand ${path.basename(file)}:\n${parsed.error.message}`,
    );
  }
  return parsed.data;
}

async function writeJson<S extends z.ZodTypeAny>(
  file: string,
  schema: S,
  value: z.infer<S>,
): Promise<void> {
  // Valideer vóór schrijven: ongeldige data komt nooit op schijf.
  const data = schema.parse(value);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  await fs.rename(tmp, file);
}

export const emptyProgress = (): UserProgress => ({
  schemaVersion: 1,
  mastery: {},
  sessions: [],
  reviewQueue: [],
  studyDays: [],
  lastStudiedAt: null,
});

export const emptySyncState = (): SyncState => ({
  schemaVersion: 1,
  processedPhotos: {},
  lastRun: null,
});

export const readCourse = () => readJson(FILES.course, CourseSchema);
export const readQuestions = () =>
  readJson(FILES.questions, QuestionBankSchema, { schemaVersion: 1, questions: [] });
export const readProgress = () =>
  readJson(FILES.progress, UserProgressSchema, emptyProgress());
export const readSyncState = () =>
  readJson(FILES.syncState, SyncStateSchema, emptySyncState());

export const writeCourse = (v: Course) => writeJson(FILES.course, CourseSchema, v);
export const writeQuestions = (v: QuestionBank) =>
  writeJson(FILES.questions, QuestionBankSchema, v);
export const writeProgress = (v: UserProgress) =>
  writeJson(FILES.progress, UserProgressSchema, v);
export const writeSyncState = (v: SyncState) =>
  writeJson(FILES.syncState, SyncStateSchema, v);

/** Alles in één keer, voor server components. */
export async function loadAll() {
  const [course, bank, progress, syncState] = await Promise.all([
    readCourse(),
    readQuestions(),
    readProgress(),
    readSyncState(),
  ]);
  return { course, questions: bank.questions, progress, syncState };
}

/**
 * Simpele in-process mutex: voorkomt dat twee snelle antwoorden elkaars
 * progress.json-update overschrijven (read-modify-write race).
 */
let chain: Promise<unknown> = Promise.resolve();
export function withProgressLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
}
