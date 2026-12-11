/**
 * Strikt datamodel voor de leeromgeving.
 *
 * Eén bron van waarheid: Zod-schema's valideren de JSON in `data/`, en de
 * TypeScript-types worden daaruit afgeleid. Zo kan een kapotte sync nooit
 * stilletjes een ongeldig bestand in de UI laten belanden.
 *
 * ID-regels (cruciaal voor behoud van voortgang):
 * - `id` van Chapter/Subchapter is een stabiele slug die na aanmaak NOOIT
 *   meer verandert, ook niet als de titel in Notion wordt aangepast.
 * - Matching bij een sync gebeurt via `source.notionBlockId` (primair) en
 *   daarna via de titel-slug (fallback). Zie `src/lib/merge.ts`.
 * - Verdwenen onderdelen worden `archived: true`, nooit verwijderd.
 */
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Bronverwijzingen                                                    */
/* ------------------------------------------------------------------ */

export const NotionSourceSchema = z.object({
  kind: z.literal("notion"),
  pageId: z.string(),
  /** Block-ID van de H1/H2 in Notion: de primaire sleutel voor matching. */
  notionBlockId: z.string(),
  url: z.string().url().optional(),
  lastEditedAt: z.string().optional(),
});

export const PhotoSourceSchema = z.object({
  kind: z.literal("photo"),
  /** Pad relatief aan de projectroot, bv. raw-notes/photos/ch1-pestel.jpg */
  file: z.string(),
  /** SHA-256 van de bestandsinhoud: detecteert wijzigingen/duplicaten. */
  sha256: z.string(),
});

export const ManualSourceSchema = z.object({
  kind: z.literal("manual"),
  note: z.string().optional(),
});

export const SourceRefSchema = z.discriminatedUnion("kind", [
  NotionSourceSchema,
  PhotoSourceSchema,
  ManualSourceSchema,
]);

/* ------------------------------------------------------------------ */
/* Lesstof                                                             */
/* ------------------------------------------------------------------ */

/**
 * Gestructureerde theorieblokken. Bewust een beperkte set zodat de UI elk
 * type mooi kan weergeven, en Notion-blokken eenduidig te mappen zijn.
 * Inline tekst ondersteunt **vet** en ==markering== (kernbegrip-highlight).
 */
export const TheoryBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string() }),
  z.object({ type: z.literal("heading"), text: z.string() }),
  z.object({
    type: z.literal("list"),
    ordered: z.boolean().default(false),
    items: z.array(z.string()).min(1),
  }),
  z.object({
    type: z.literal("callout"),
    tone: z.enum(["info", "tip", "warning", "example"]).default("info"),
    title: z.string().optional(),
    text: z.string(),
  }),
  z.object({
    type: z.literal("table"),
    headers: z.array(z.string()).min(1),
    rows: z.array(z.array(z.string())),
  }),
  z.object({
    /** Uitgeschreven handgeschreven notitie (resultaat van de vision-stap). */
    type: z.literal("photoNote"),
    file: z.string(),
    transcription: z.string(),
    /** Beschrijving van schema's/pijlen/tekeningen op de foto. */
    diagramDescription: z.string().optional(),
  }),
  z.object({
    /** Formule uit een Notion-vergelijkingsblok (LaTeX), weergegeven met KaTeX. */
    type: z.literal("equation"),
    latex: z.string(),
  }),
  z.object({
    /** Afbeelding uit Notion (bv. een formule), lokaal opgeslagen in public/. */
    type: z.literal("image"),
    src: z.string(),
    caption: z.string().optional(),
  }),
]);

export const KeyTermSchema = z.object({
  term: z.string(),
  definition: z.string(),
  /** Optioneel: afbeelding die bij het begrip hoort (bv. de formule). */
  image: z.string().optional(),
});

export const SlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id moet een kebab-case slug zijn");

export const SubchapterSchema = z.object({
  id: SlugSchema,
  chapterId: SlugSchema,
  title: z.string(),
  order: z.number().int().nonnegative(),
  summary: z.string(),
  blocks: z.array(TheoryBlockSchema),
  keyTerms: z.array(KeyTermSchema),
  sources: z.array(SourceRefSchema),
  /** Hash van de inhoud; wijzigt deze, dan worden vragen opnieuw gegenereerd. */
  contentHash: z.string(),
  updatedAt: z.string(),
  archived: z.boolean().default(false),
});

export const ChapterSchema = z.object({
  id: SlugSchema,
  title: z.string(),
  order: z.number().int().nonnegative(),
  summary: z.string(),
  source: SourceRefSchema.optional(),
  subchapters: z.array(SubchapterSchema),
  archived: z.boolean().default(false),
});

export const CourseSchema = z.object({
  id: SlugSchema,
  title: z.string(),
  description: z.string(),
  /** Bv. "Bedrijfskunde, jaar 2, blok 3" */
  context: z.string().optional(),
  chapters: z.array(ChapterSchema),
  lastSyncedAt: z.string().nullable(),
  schemaVersion: z.literal(1),
});

/* ------------------------------------------------------------------ */
/* Vragen                                                              */
/* ------------------------------------------------------------------ */

const QuestionBase = z.object({
  id: z.string(),
  chapterId: SlugSchema,
  subchapterId: SlugSchema,
  difficulty: z.enum(["basis", "gemiddeld", "gevorderd"]).default("gemiddeld"),
  /** contentHash van het subhoofdstuk op het moment van genereren. */
  generatedFromHash: z.string(),
  origin: z.enum(["mock", "ai", "manual"]),
});

export const MultipleChoiceSchema = QuestionBase.extend({
  type: z.literal("mc"),
  prompt: z.string(),
  options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string(),
        /** Waarom deze optie goed/fout is: getoond als directe feedback. */
        explanation: z.string(),
      }),
    )
    .min(2),
  correctOptionId: z.string(),
});

export const OpenQuestionSchema = QuestionBase.extend({
  type: z.literal("open"),
  prompt: z.string(),
  modelAnswer: z.string(),
  /** Optioneel: afbeelding bij het modelantwoord (bv. de formule). */
  modelImage: z.string().optional(),
  /** Beoordelingspunten waarmee je je eigen antwoord nakijkt. */
  rubric: z.array(z.string()).min(1),
});

export const FlashcardSchema = QuestionBase.extend({
  type: z.literal("flashcard"),
  front: z.string(),
  back: z.string(),
  /** Optioneel: afbeelding op de achterkant (bv. de formule). */
  backImage: z.string().optional(),
});

export const QuestionSchema = z.discriminatedUnion("type", [
  MultipleChoiceSchema,
  OpenQuestionSchema,
  FlashcardSchema,
]);

export const QuestionBankSchema = z.object({
  schemaVersion: z.literal(1),
  questions: z.array(QuestionSchema),
});

/* ------------------------------------------------------------------ */
/* Voortgang                                                           */
/* ------------------------------------------------------------------ */

/** 1 = goed, 0.5 = deels goed (open vraag), 0 = fout */
export const AttemptResultSchema = z.union([
  z.literal(0),
  z.literal(0.5),
  z.literal(1),
]);

export const SubchapterMasterySchema = z.object({
  subchapterId: SlugSchema,
  chapterId: SlugSchema,
  /** 0–100, exponentieel voortschrijdend gemiddelde van pogingen. */
  score: z.number().min(0).max(100),
  attempts: z.number().int().nonnegative(),
  lastStudiedAt: z.string().nullable(),
});

export const QuizSessionSchema = z.object({
  id: z.string(),
  scope: z.enum(["subchapter", "chapter", "smart", "flashcards"]),
  /** subchapterId of chapterId, afhankelijk van scope (leeg bij smart). */
  targetId: z.string().nullable(),
  startedAt: z.string(),
  completedAt: z.string(),
  answers: z.array(
    z.object({
      questionId: z.string(),
      subchapterId: SlugSchema,
      result: AttemptResultSchema,
    }),
  ),
  scorePct: z.number().min(0).max(100),
});

export const ReviewItemSchema = z.object({
  questionId: z.string(),
  subchapterId: SlugSchema,
  addedAt: z.string(),
  /** Hoe vaak achter elkaar fout: bepaalt prioriteit in de slimme mix. */
  missCount: z.number().int().positive(),
});

export const UserProgressSchema = z.object({
  schemaVersion: z.literal(1),
  mastery: z.record(z.string(), SubchapterMasterySchema),
  sessions: z.array(QuizSessionSchema),
  reviewQueue: z.array(ReviewItemSchema),
  /** YYYY-MM-DD datums waarop gestudeerd is (voor de reeks/streak). */
  studyDays: z.array(z.string()),
  lastStudiedAt: z.string().nullable(),
});

/* ------------------------------------------------------------------ */
/* Sync-administratie                                                  */
/* ------------------------------------------------------------------ */

export const SyncStateSchema = z.object({
  schemaVersion: z.literal(1),
  /** sha256 -> verwerkingsinfo; voorkomt dubbele verwerking van foto's. */
  processedPhotos: z.record(
    z.string(),
    z.object({
      file: z.string(),
      processedAt: z.string(),
      linkedSubchapterId: z.string().nullable(),
    }),
  ),
  lastRun: z
    .object({
      startedAt: z.string(),
      finishedAt: z.string(),
      ok: z.boolean(),
      log: z.array(z.string()),
    })
    .nullable(),
});

/* ------------------------------------------------------------------ */
/* Afgeleide types                                                     */
/* ------------------------------------------------------------------ */

export type SourceRef = z.infer<typeof SourceRefSchema>;
export type TheoryBlock = z.infer<typeof TheoryBlockSchema>;
export type KeyTerm = z.infer<typeof KeyTermSchema>;
export type Subchapter = z.infer<typeof SubchapterSchema>;
export type Chapter = z.infer<typeof ChapterSchema>;
export type Course = z.infer<typeof CourseSchema>;
export type MultipleChoiceQuestion = z.infer<typeof MultipleChoiceSchema>;
export type OpenQuestion = z.infer<typeof OpenQuestionSchema>;
export type Flashcard = z.infer<typeof FlashcardSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type QuestionBank = z.infer<typeof QuestionBankSchema>;
export type AttemptResult = z.infer<typeof AttemptResultSchema>;
export type SubchapterMastery = z.infer<typeof SubchapterMasterySchema>;
export type QuizSession = z.infer<typeof QuizSessionSchema>;
export type ReviewItem = z.infer<typeof ReviewItemSchema>;
export type UserProgress = z.infer<typeof UserProgressSchema>;
export type SyncState = z.infer<typeof SyncStateSchema>;
export type QuizScope = QuizSession["scope"];

/** Invoertypes (velden met een default zijn optioneel), voor handgeschreven data. */
export type TheoryBlockInput = z.input<typeof TheoryBlockSchema>;

/** Omit die over elke variant van een union werkt. */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** Vraag zoals een AI-provider hem aanlevert (zonder administratievelden). */
export type GeneratedQuestion = DistributiveOmit<Question, "generatedFromHash" | "origin">;
