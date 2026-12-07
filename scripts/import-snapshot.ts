/**
 * Importeer een Notion-snapshot (gemaakt zonder API-sleutel, alleen-lezen) in data/.
 *
 *   npx tsx scripts/import-snapshot.ts <snapshot.json> [imgmap.json]
 *
 * snapshot.json: { title, chapters: IncomingChapter[] } waarbij keyTerms/summary
 * mogen ontbreken. Afbeeldingen met src "ref:<notion-file-block://...>" worden via
 * imgmap.json vertaald naar /notion-images/...; zonder match valt het blok weg.
 * Werkt verder hetzelfde als `npm run sync`: ID-behoudend mergen, vragen genereren
 * voor nieuwe/gewijzigde onderdelen, herhaalrij opschonen.
 */
import { promises as fs } from "node:fs";
import { readCourse, readProgress, readQuestions, writeCourse, writeProgress, writeQuestions } from "../src/lib/data";
import { mergeCourse, type IncomingChapter } from "../src/lib/merge";
import type { Question, Subchapter, TheoryBlock } from "../src/lib/schema";
import { OfflineProvider } from "./pipeline/ai";
import { extractKeyTerms } from "./pipeline/notion";

const [snapshotPath, imgmapPath] = process.argv.slice(2);
if (!snapshotPath) {
  console.error("Gebruik: tsx scripts/import-snapshot.ts <snapshot.json> [imgmap.json]");
  process.exit(1);
}

function summarize(blocks: TheoryBlock[]): string {
  const p = blocks.find((b) => b.type === "paragraph");
  const intro = p && p.type === "paragraph" ? p.text.replace(/==|\*\*/g, "").split(/(?<=[.!?])\s+/).slice(0, 2).join(" ") : "";
  const topics = blocks
    .filter((b): b is Extract<TheoryBlock, { type: "heading" }> => b.type === "heading" && !/^(module|chapter|part)\b/i.test(b.text))
    .map((b) => b.text);
  if (intro.length >= 40 || !topics.length) return intro;
  return `${topics.slice(0, 4).join(", ")}${topics.length > 4 ? " en meer" : ""}.`;
}

async function main() {
  const snap = JSON.parse(await fs.readFile(snapshotPath, "utf8")) as { title: string; chapters: IncomingChapter[] };
  const imgmap: Record<string, string> = imgmapPath ? JSON.parse(await fs.readFile(imgmapPath, "utf8")) : {};
  let missing = 0;

  const chapters: IncomingChapter[] = snap.chapters.map((c) => ({
    ...c,
    subchapters: c.subchapters.map((s) => {
      const blocks = s.blocks.flatMap((b): TheoryBlock[] => {
        if (b.type !== "image" || !b.src.startsWith("ref:")) return [b];
        const local = imgmap[b.src.slice(4)];
        if (!local) missing++;
        return local ? [{ ...b, src: local }] : [];
      });
      return { ...s, blocks, summary: s.summary || summarize(blocks), keyTerms: s.keyTerms?.length ? s.keyTerms : extractKeyTerms(blocks) };
    }),
  }));
  if (!chapters.length) throw new Error("Snapshot bevat 0 hoofdstukken; er is niets gewijzigd.");
  if (missing) console.log(`Let op: ${missing} afbeelding(en) zonder lokaal bestand overgeslagen`);

  const [course, bank, progress] = await Promise.all([readCourse(), readQuestions(), readProgress()]);
  const r = mergeCourse(course, chapters, { archiveNonNotion: true });
  const merged = { ...r.course, title: snap.title, description: `Lesstof uit Notion: ${snap.title}.`, context: undefined };
  console.log(`Merge: ${r.added.length} nieuw, ${r.changed.length} gewijzigd, ${r.unchanged.length} ongewijzigd, ${r.archived.length} gearchiveerd, ${r.restored.length} hersteld`);

  const ai = new OfflineProvider();
  const subById = new Map<string, Subchapter>(merged.chapters.flatMap((c) => c.subchapters).map((s) => [s.id, s]));
  let questions: Question[] = bank.questions;
  for (const id of r.needsQuestions) {
    const sub = subById.get(id);
    if (!sub) continue;
    const fresh = await ai.generateQuestions(sub);
    questions = questions.filter((q) => q.subchapterId !== id || q.origin === "manual");
    const used = new Set(questions.map((q) => q.id));
    for (const q of fresh) {
      let qid = q.id;
      for (let n = 2; used.has(qid); n++) qid = `${q.id}-v${n}`;
      used.add(qid);
      questions.push({ ...q, id: qid, generatedFromHash: sub.contentHash, origin: "ai" } as Question);
    }
  }
  console.log(`Vragen: ${r.needsQuestions.length} onderdelen (her)gegenereerd, ${questions.length} totaal`);

  const valid = new Set(questions.map((q) => q.id));
  await writeCourse({ ...merged, lastSyncedAt: new Date().toISOString() });
  await writeQuestions({ schemaVersion: 1, questions });
  await writeProgress({ ...progress, reviewQueue: progress.reviewQueue.filter((q) => valid.has(q.questionId)) });
  console.log("Import voltooid.");
}

main().catch((err) => {
  console.error(`Import mislukt: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
