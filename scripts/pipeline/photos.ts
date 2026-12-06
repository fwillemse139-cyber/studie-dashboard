/**
 * Foto-pipeline: scant raw-notes/photos/ op nieuwe afbeeldingen, houdt via
 * SHA-256 bij wat al verwerkt is, laat nieuwe foto's uitschrijven door de
 * AI-provider en koppelt ze aan een subhoofdstuk.
 *
 * Koppeling, in volgorde van voorrang:
 *   1. Bestandsnaam begint met een subhoofdstuk-id: `vrio-model__college4.jpg`
 *   2. Submap met een subhoofdstuk-id: `photos/vrio-model/college4.jpg`
 *   3. Voorstel van de AI-provider (bij voldoende zekerheid)
 *   4. Anders: niet gekoppeld; verschijnt in het sync-log zodat je het kunt hernoemen
 */
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Course, SyncState } from "../../src/lib/schema";
import { activeSubchapters } from "../../src/lib/mastery";
import { subchapterHash } from "../../src/lib/merge";
import type { AIProvider } from "./ai";

const EXT = new Map([
  [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".png", "image/png"], [".webp", "image/webp"],
] as const);

export const PHOTO_DIR = path.join(process.cwd(), "raw-notes", "photos");

async function walk(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  const out: string[] = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (EXT.has(path.extname(e.name).toLowerCase() as never)) out.push(p);
  }
  return out;
}

export interface PhotoResult {
  processed: number;
  skipped: number;
  unlinked: string[];
  /** Subhoofdstukken waarvan de inhoud veranderde (-> vragen opnieuw genereren) */
  touched: string[];
}

export async function processPhotos(
  course: Course, state: SyncState, ai: AIProvider, log: (m: string) => void, now = new Date(),
): Promise<PhotoResult> {
  const files = await walk(PHOTO_DIR);
  const subs = activeSubchapters(course);
  const subIds = new Set(subs.map((s) => s.id));
  const result: PhotoResult = { processed: 0, skipped: 0, unlinked: [], touched: [] };
  log(`Foto's: ${files.length} gevonden in raw-notes/photos/`);

  for (const abs of files) {
    const rel = path.relative(process.cwd(), abs).split(path.sep).join("/");
    const buf = await fs.readFile(abs);
    const sha = createHash("sha256").update(buf).digest("hex");

    if (state.processedPhotos[sha]) {
      result.skipped++;
      continue;
    }
    // Al gekoppeld via de mock-data of een eerdere run met andere state?
    const already = subs.find((s) => s.sources.some((src) => src.kind === "photo" && src.sha256 === sha));
    if (already) {
      state.processedPhotos[sha] = { file: rel, processedAt: now.toISOString(), linkedSubchapterId: already.id };
      result.skipped++;
      continue;
    }

    const base = path.basename(abs, path.extname(abs)).toLowerCase();
    const parent = path.basename(path.dirname(abs)).toLowerCase();
    let target: string | null =
      [...subIds].find((id) => base.startsWith(`${id}__`) || base === id) ??
      (subIds.has(parent) ? parent : null);

    const t = await ai.transcribePhoto({
      file: rel,
      imageBase64: buf.toString("base64"),
      mediaType: EXT.get(path.extname(abs).toLowerCase() as never)!,
      candidates: subs.map(({ id, title, summary }) => ({ id, title, summary })),
    });
    if (!target && t.suggestedSubchapterId && t.confidence >= 0.4) target = t.suggestedSubchapterId;

    if (!target) {
      result.unlinked.push(rel);
      log(`  ! ${rel}: geen subhoofdstuk gevonden. Hernoem naar '<subhoofdstuk-id>__naam${path.extname(abs)}'.`);
      state.processedPhotos[sha] = { file: rel, processedAt: now.toISOString(), linkedSubchapterId: null };
      continue;
    }

    for (const ch of course.chapters) {
      const sub = ch.subchapters.find((s) => s.id === target);
      if (!sub) continue;
      // Vervangt een eerdere versie van dezelfde foto (zelfde pad, nieuwe hash).
      sub.blocks = sub.blocks.filter((b) => !(b.type === "photoNote" && b.file === rel));
      sub.sources = sub.sources.filter((s) => !(s.kind === "photo" && s.file === rel));
      sub.blocks.push({ type: "photoNote", file: rel, transcription: t.transcription, diagramDescription: t.diagramDescription });
      sub.sources.push({ kind: "photo", file: rel, sha256: sha });
      sub.contentHash = subchapterHash(sub);
      sub.updatedAt = now.toISOString();
    }
    state.processedPhotos[sha] = { file: rel, processedAt: now.toISOString(), linkedSubchapterId: target };
    result.processed++;
    if (!result.touched.includes(target)) result.touched.push(target);
    log(`  + ${rel} -> ${target}`);
  }
  return result;
}
