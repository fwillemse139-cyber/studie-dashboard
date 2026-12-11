/**
 * Study layer on top of the Notion course: per module the learning objectives
 * (derived from the Notion notes) and an optional study guide written for this
 * dashboard. Study guides are original explanations and questions; they are kept
 * separate from the Notion notes in the UI.
 *
 * Files (read at runtime, server-side only):
 * - data/study/module-map.json      Notion subchapter id -> module code (e.g. FI-06)
 * - data/study/objectives-en.json   module code -> objectives, in order a, b, c, ...
 * - data/study/guides/<CODE>.json   optional study guide per module
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";

const STUDY_DIR = path.join(process.cwd(), "data", "study");

const TextSchema = z.string().min(1);

export const GuideSchema = z.object({
  module: z.string(),
  overview: z.array(TextSchema).min(1),
  formulas: z
    .array(
      z.object({
        name: TextSchema,
        tex: TextSchema,
        symbols: z.array(z.object({ tex: TextSchema, meaning: TextSchema })).default([]),
        note: z.string().optional(),
      }),
    )
    .default([]),
  example: z
    .object({
      title: TextSchema,
      problem: TextSchema,
      steps: z.array(z.object({ text: TextSchema, tex: z.string().optional() })).min(1),
      answer: TextSchema,
    })
    .optional(),
  checks: z
    .array(
      z.object({
        objective: z.string().optional(),
        question: TextSchema,
        options: z.array(z.object({ key: z.string(), text: TextSchema })).min(2),
        answer: z.string(),
        reasoning: TextSchema,
      }),
    )
    .default([]),
  mistakes: z.array(TextSchema).default([]),
  review: z.array(TextSchema).default([]),
});

export type Guide = z.infer<typeof GuideSchema>;
export interface Objective {
  code: string;
  text: string;
}
export interface StudyModule {
  code: string;
  objectives: Objective[];
  guide: Guide | null;
}

async function readJson(file: string): Promise<unknown | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

let cache: { map: Record<string, string>; objectives: Record<string, string[]> } | null = null;

async function indexes() {
  if (cache) return cache;
  const map = ((await readJson(path.join(STUDY_DIR, "module-map.json"))) ?? {}) as Record<string, string>;
  const objectives = ((await readJson(path.join(STUDY_DIR, "objectives-en.json"))) ?? {}) as Record<string, string[]>;
  cache = { map, objectives };
  return cache;
}

const letter = (i: number) => String.fromCharCode(97 + i);

/** Study data for one Notion subchapter, or null if it is not mapped to a module. */
export async function loadStudyModule(subchapterId: string): Promise<StudyModule | null> {
  const { map, objectives } = await indexes();
  const code = map[subchapterId];
  if (!code || code.startsWith("_")) return null;
  const raw = await readJson(path.join(STUDY_DIR, "guides", `${code}.json`));
  let guide: Guide | null = null;
  if (raw) {
    const parsed = GuideSchema.safeParse(raw);
    if (!parsed.success) throw new Error(`Study guide ${code} is invalid: ${parsed.error.issues.map((i) => i.path.join(".") + " " + i.message).join("; ")}`);
    guide = parsed.data;
  }
  return {
    code,
    objectives: (objectives[code] ?? []).map((text, i) => ({ code: `${code}.${letter(i)}`, text })),
    guide,
  };
}

/** Per subchapter: module code, objective count and whether a guide exists. For overviews. */
export async function loadStudyIndex(): Promise<Record<string, { code: string; objectives: number; guide: boolean }>> {
  const { map, objectives } = await indexes();
  let guides: string[] = [];
  try {
    guides = (await fs.readdir(path.join(STUDY_DIR, "guides"))).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  } catch {
    guides = [];
  }
  const out: Record<string, { code: string; objectives: number; guide: boolean }> = {};
  for (const [sub, code] of Object.entries(map)) {
    if (sub.startsWith("_")) continue;
    out[sub] = { code, objectives: objectives[code]?.length ?? 0, guide: guides.includes(code) };
  }
  return out;
}

export interface ChapterMeta {
  code: string;
  /** Exam weight range in % [min, max], or null for non-exam material. */
  weight: [number, number] | null;
}

/** Course chapter id -> study code and exam weight range. */
export async function loadChapterMeta(): Promise<Record<string, ChapterMeta>> {
  const raw = ((await readJson(path.join(STUDY_DIR, "chapters.json"))) ?? {}) as Record<string, ChapterMeta | string>;
  return Object.fromEntries(Object.entries(raw).filter((e): e is [string, ChapterMeta] => typeof e[1] === "object"));
}

export const formatWeight = (w: ChapterMeta["weight"]) => (w ? `${w[0]}–${w[1]}% of the exam` : "Background reading, not examined directly");
