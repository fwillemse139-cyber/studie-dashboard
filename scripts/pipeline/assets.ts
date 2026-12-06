/**
 * Afbeeldingen uit Notion lokaal opslaan in public/notion-images/.
 * Notion-bestandslinks verlopen na een uur, dus we downloaden ze tijdens de
 * sync en committen ze mee. De bestandsnaam is stabiel per afbeelding: een
 * ongewijzigde afbeelding wordt niet opnieuw gedownload.
 */
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

export const IMAGE_DIR = path.join(process.cwd(), "public", "notion-images");
const PUBLIC_PREFIX = "/notion-images/";
const EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"]);

export interface AssetSink {
  /** Geeft het publieke pad terug, of null als downloaden mislukt. */
  save(blockId: string, url: string): Promise<string | null>;
}

export class ImageStore implements AssetSink {
  readonly used = new Set<string>();
  downloaded = 0;
  constructor(private log: (m: string) => void, private dryRun = false) {}

  async save(blockId: string, url: string) {
    const u = new URL(url);
    // Pad zonder query (de query bevat de verlopende handtekening).
    const key = createHash("sha256").update(u.hostname + u.pathname).digest("hex").slice(0, 10);
    const ext = path.extname(u.pathname).toLowerCase();
    const name = `${blockId.replace(/-/g, "").slice(0, 12)}-${key}${EXTS.has(ext) ? ext : ".png"}`;
    this.used.add(name);
    const file = path.join(IMAGE_DIR, name);
    if (await fs.stat(file).catch(() => null)) return PUBLIC_PREFIX + name;
    if (this.dryRun) return PUBLIC_PREFIX + name;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fs.mkdir(IMAGE_DIR, { recursive: true });
      await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
      this.downloaded++;
      return PUBLIC_PREFIX + name;
    } catch (e) {
      this.log(`  · Afbeelding ${blockId} niet gedownload: ${e instanceof Error ? e.message : e}`);
      this.used.delete(name);
      return null;
    }
  }

  /** Verwijdert afbeeldingen die niet meer in Notion staan. */
  async prune() {
    const files = await fs.readdir(IMAGE_DIR).catch(() => [] as string[]);
    let removed = 0;
    for (const f of files) {
      if (!this.used.has(f)) {
        await fs.rm(path.join(IMAGE_DIR, f), { force: true });
        removed++;
      }
    }
    return removed;
  }
}
