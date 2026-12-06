/**
 * Sync-pipeline: Notion + handgeschreven foto's -> data/
 *
 *   npm run sync                 volledige sync (Notion indien geconfigureerd + foto's)
 *   npm run sync -- --dry-run    laat zien wat er zou veranderen, schrijft niets
 *   npm run sync -- --photos     alleen de foto-map verwerken
 *   npm run sync -- --drop-mock  archiveer de mock-dataset bij je eerste echte sync
 *
 * Ook aan te roepen via de knop "Sync nu" (POST /api/sync).
 *
 * Stappen:
 *   1. Notion ophalen en ID-behoudend mergen       (src/lib/merge.ts)
 *   2. Nieuwe foto's uitschrijven en koppelen         (pipeline/photos.ts)
 *   3. Vragen (her)genereren voor nieuwe/gewijzigde subhoofdstukken
 *   4. Herhaalrij opschonen voor vervallen vragen (voortgang blijft intact)
 *   5. Alles gevalideerd en atomair wegschrijven
 */
import "dotenv/config";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  DATA_DIR, readCourse, readProgress, readQuestions, readSyncState,
  writeCourse, writeProgress, writeQuestions, writeSyncState,
} from "../src/lib/data";
import { mergeCourse } from "../src/lib/merge";
import type { Question, Subchapter } from "../src/lib/schema";
import { createProvider } from "./pipeline/ai";
import { fetchNotionCourse } from "./pipeline/notion";
import { processPhotos } from "./pipeline/photos";
import { ImageStore } from "./pipeline/assets";

const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry-run");
const PHOTOS_ONLY = args.has("--photos");
const DROP_MOCK = args.has("--drop-mock");
const LOCK = path.join(DATA_DIR, ".sync.lock");

const logLines: string[] = [];
const log = (m: string) => {
  logLines.push(m);
  console.log(m);
};

async function acquireLock() {
  try {
    await fs.writeFile(LOCK, String(process.pid), { flag: "wx" });
  } catch {
    const stat = await fs.stat(LOCK).catch(() => null);
    // Lock ouder dan 10 min = achtergebleven na een crash.
    if (stat && Date.now() - stat.mtimeMs > 10 * 60_000) {
      await fs.rm(LOCK, { force: true });
      return acquireLock();
    }
    throw new Error("Er draait al een sync. Probeer het zo opnieuw.");
  }
}

async function main() {
  const startedAt = new Date().toISOString();
  if (!DRY) await acquireLock();
  const ai = createProvider(log);
  log(`Sync gestart${DRY ? " (dry run)" : ""} · AI-provider: ${ai.name}`);

  const [initialCourse, bank, initialProgress, state] = await Promise.all([readCourse(), readQuestions(), readProgress(), readSyncState()]);
  let course = initialCourse;
  let progress = initialProgress;
  const needsQuestions = new Set<string>();

  // 1. Notion
  const { NOTION_API_KEY, NOTION_ROOT_PAGE_ID } = process.env;
  if (PHOTOS_ONLY) {
    log("Notion overgeslagen (--photos)");
  } else if (!NOTION_API_KEY || !NOTION_ROOT_PAGE_ID) {
    log("Notion overgeslagen: NOTION_API_KEY of NOTION_ROOT_PAGE_ID ontbreekt in .env");
  } else {
    const images = new ImageStore(log, DRY);
    const incoming = await fetchNotionCourse({
      apiKey: NOTION_API_KEY,
      rootPageId: NOTION_ROOT_PAGE_ID,
      log,
      assets: images,
      exclude: (process.env.NOTION_EXCLUDE ?? "").split(","),
    });
    if (!incoming.chapters.length) {
      throw new Error("Notion gaf 0 hoofdstukken terug. Is de integratie gekoppeld aan de pagina en staan er H1-koppen of subpagina's op? Er is niets gewijzigd.");
    }
    const r = mergeCourse(course, incoming.chapters, { archiveNonNotion: DROP_MOCK });
    if (incoming.title && incoming.title !== course.title) {
      log(`Cursustitel: '${course.title}' -> '${incoming.title}'`);
      r.course = { ...r.course, title: incoming.title, description: `Lesstof uit Notion: ${incoming.title}.`, context: undefined };
    }
    course = r.course;
    const removed = DRY ? 0 : await images.prune();
    log(`Afbeeldingen: ${images.downloaded} gedownload, ${images.used.size} in gebruik, ${removed} opgeruimd`);
    r.needsQuestions.forEach((id) => needsQuestions.add(id));
    log(`Merge: ${r.added.length} nieuw, ${r.changed.length} gewijzigd, ${r.unchanged.length} ongewijzigd, ${r.archived.length} gearchiveerd, ${r.restored.length} hersteld`);
  }

  // 2. Foto's
  const photos = await processPhotos(course, state, ai, log);
  photos.touched.forEach((id) => needsQuestions.add(id));
  log(`Foto's: ${photos.processed} verwerkt, ${photos.skipped} al bekend, ${photos.unlinked.length} niet gekoppeld`);

  // 3. Vragen genereren
  const subById = new Map<string, Subchapter>(course.chapters.flatMap((c) => c.subchapters).map((s) => [s.id, s]));
  let questions: Question[] = bank.questions;
  for (const id of needsQuestions) {
    const sub = subById.get(id);
    if (!sub) continue;
    const fresh = await ai.generateQuestions(sub);
    // Handmatig toegevoegde vragen blijven altijd staan.
    questions = questions.filter((q) => q.subchapterId !== id || q.origin === "manual");
    const used = new Set(questions.map((q) => q.id));
    for (const q of fresh) {
      let qid = q.id;
      for (let n = 2; used.has(qid); n++) qid = `${q.id}-v${n}`;
      used.add(qid);
      questions.push({ ...q, id: qid, generatedFromHash: sub.contentHash, origin: "ai" } as Question);
    }
    log(`Vragen: ${fresh.length} gegenereerd voor '${sub.title}'`);
  }

  // 4. Herhaalrij opschonen (beheersingsscores blijven ongemoeid)
  const valid = new Set(questions.map((q) => q.id));
  const before = progress.reviewQueue.length;
  progress = { ...progress, reviewQueue: progress.reviewQueue.filter((r) => valid.has(r.questionId)) };
  if (before !== progress.reviewQueue.length) log(`Herhaalrij: ${before - progress.reviewQueue.length} vervallen vragen verwijderd`);

  // 5. Schrijven
  state.lastRun = { startedAt, finishedAt: new Date().toISOString(), ok: true, log: logLines.slice(-60) };
  if (DRY) {
    log("Dry run: niets weggeschreven.");
    return;
  }
  await writeCourse({ ...course, lastSyncedAt: new Date().toISOString() });
  await writeQuestions({ schemaVersion: 1, questions });
  await writeProgress(progress);
  await writeSyncState(state);
  log("Sync voltooid.");
}

main()
  .catch(async (err) => {
    log(`Sync mislukt: ${err instanceof Error ? err.message : String(err)}`);
    if (err instanceof Error && err.stack) log(err.stack.split("\n").slice(1, 6).join("\n"));
    if (!DRY) {
      const state = await readSyncState().catch(() => null);
      if (state) {
        state.lastRun = { startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), ok: false, log: logLines.slice(-60) };
        await writeSyncState(state).catch(() => undefined);
      }
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    if (!DRY) await fs.rm(LOCK, { force: true });
  });
