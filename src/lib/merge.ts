/**
 * ID-behoudende merge van nieuw gesynchroniseerde inhoud in de bestaande
 * cursus. Dit is de kern van de regel "bestaande id's worden nooit
 * overschreven of gereset".
 *
 * Matchvolgorde voor een binnenkomend (sub)hoofdstuk:
 *   1. Zelfde Notion block-ID        -> blijft hetzelfde item (ook na hernoemen of verplaatsen)
 *   2. Zelfde titel-slug             -> blijft hetzelfde item (bv. na kopiëren in Notion)
 *   3. Geen match                    -> nieuw item met een nieuwe unieke slug
 *
 * Items die niet meer in de bron staan worden `archived: true` (voortgang en
 * toetshistorie blijven bewaard; verschijnt het item later weer, dan wordt het
 * gede-archiveerd met hetzelfde id).
 *
 * Foto-notities (`photoNote`-blokken + photo-bronnen) worden bij een
 * Notion-merge behouden: die komen uit de foto-pipeline, niet uit Notion.
 */
import { createHash } from "node:crypto";
import type { Chapter, Course, KeyTerm, SourceRef, Subchapter, TheoryBlock } from "./schema";

export interface IncomingSubchapter {
  title: string;
  summary?: string;
  blocks: TheoryBlock[];
  keyTerms: KeyTerm[];
  source: SourceRef;
}

export interface IncomingChapter {
  title: string;
  summary?: string;
  source: SourceRef;
  subchapters: IncomingSubchapter[];
}

export interface MergeReport {
  course: Course;
  added: string[];
  changed: string[];
  unchanged: string[];
  archived: string[];
  restored: string[];
  /** Subhoofdstukken waarvoor (opnieuw) vragen gegenereerd moeten worden. */
  needsQuestions: string[];
}

export function slugify(input: string): string {
  return (
    input
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " en ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/g, "") || "onderdeel"
  );
}

function uniqueSlug(base: string, used: Set<string>): string {
  let slug = base;
  let n = 2;
  while (used.has(slug)) slug = `${base}-${n++}`;
  used.add(slug);
  return slug;
}

export function hashContent(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

export function subchapterHash(s: Pick<Subchapter, "title" | "summary" | "blocks" | "keyTerms">): string {
  return hashContent({ t: s.title, s: s.summary, b: s.blocks, k: s.keyTerms });
}

const notionKey = (src: SourceRef | undefined) => (src?.kind === "notion" ? src.notionBlockId : null);

const isNotionSourced = (sources: (SourceRef | undefined)[]) => sources.some((s) => s?.kind === "notion");

export interface MergeOptions {
  now?: Date;
  /** Archiveer ook handmatige/mock-items die niet in de bron staan. */
  archiveNonNotion?: boolean;
}

export function mergeCourse(existing: Course, incoming: IncomingChapter[], opts: MergeOptions = {}): MergeReport {
  const nowIso = (opts.now ?? new Date()).toISOString();
  const report: Omit<MergeReport, "course"> = {
    added: [], changed: [], unchanged: [], archived: [], restored: [], needsQuestions: [],
  };

  // Indexen over ALLE bestaande items (ook gearchiveerde: die kunnen terugkomen).
  const chapterByNotion = new Map<string, Chapter>();
  const chapterBySlug = new Map<string, Chapter>();
  const subByNotion = new Map<string, Subchapter>();
  const subBySlug = new Map<string, Subchapter[]>();
  const usedChapterIds = new Set<string>();
  const usedSubIds = new Set<string>();

  for (const c of existing.chapters) {
    usedChapterIds.add(c.id);
    const nk = notionKey(c.source);
    if (nk) chapterByNotion.set(nk, c);
    chapterBySlug.set(slugify(c.title), c);
    for (const s of c.subchapters) {
      usedSubIds.add(s.id);
      for (const src of s.sources) {
        const k = notionKey(src);
        if (k) subByNotion.set(k, s);
      }
      const key = slugify(s.title);
      subBySlug.set(key, [...(subBySlug.get(key) ?? []), s]);
    }
  }

  const claimedChapters = new Set<string>();
  const claimedSubs = new Set<string>();
  const resultChapters: Chapter[] = [];

  incoming.forEach((inc, chapterIdx) => {
    const nk = notionKey(inc.source);
    let match = (nk && chapterByNotion.get(nk)) || chapterBySlug.get(slugify(inc.title));
    if (match && claimedChapters.has(match.id)) match = undefined;

    const chapterId = match ? match.id : uniqueSlug(slugify(inc.title), usedChapterIds);
    claimedChapters.add(chapterId);
    if (match?.archived) report.restored.push(chapterId);

    const subchapters: Subchapter[] = inc.subchapters.map((incSub, subIdx) => {
      const sk = notionKey(incSub.source);
      const slugKey = slugify(incSub.title);
      let prev: Subchapter | undefined = sk ? subByNotion.get(sk) : undefined;
      if (!prev) {
        // Bij titel-match: voorkeur voor een kandidaat binnen hetzelfde hoofdstuk.
        const cands = (subBySlug.get(slugKey) ?? []).filter((s) => !claimedSubs.has(s.id));
        prev = cands.find((s) => s.chapterId === chapterId) ?? cands[0];
      }
      if (prev && claimedSubs.has(prev.id)) prev = undefined;

      const id = prev ? prev.id : uniqueSlug(slugKey, usedSubIds);
      claimedSubs.add(id);

      // Foto-inhoud behouden: die komt niet uit Notion.
      const keptPhotoBlocks = (prev?.blocks ?? []).filter((b) => b.type === "photoNote");
      const keptPhotoSources = (prev?.sources ?? []).filter((s) => s.kind === "photo");

      const draft = {
        title: incSub.title,
        summary: incSub.summary ?? prev?.summary ?? "",
        blocks: [...incSub.blocks, ...keptPhotoBlocks],
        keyTerms: incSub.keyTerms,
      };
      const contentHash = subchapterHash(draft);

      if (!prev) {
        report.added.push(id);
        report.needsQuestions.push(id);
      } else if (prev.contentHash !== contentHash || prev.chapterId !== chapterId) {
        report.changed.push(id);
        if (prev.contentHash !== contentHash) report.needsQuestions.push(id);
      } else {
        report.unchanged.push(id);
      }
      if (prev?.archived) report.restored.push(id);

      return {
        id,
        chapterId,
        title: draft.title,
        order: subIdx,
        summary: draft.summary,
        blocks: draft.blocks,
        keyTerms: draft.keyTerms,
        sources: [incSub.source, ...keptPhotoSources],
        contentHash,
        updatedAt: prev && prev.contentHash === contentHash ? prev.updatedAt : nowIso,
        archived: false,
      } satisfies Subchapter;
    });

    resultChapters.push({
      id: chapterId,
      title: inc.title,
      order: chapterIdx,
      summary: inc.summary ?? match?.summary ?? "",
      source: inc.source,
      subchapters,
      archived: false,
    });
  });

  // Niet-geclaimde bestaande items: archiveren (nooit verwijderen).
  const shouldArchive = (sources: (SourceRef | undefined)[]) =>
    opts.archiveNonNotion || isNotionSourced(sources);

  const leftoverSubs: Subchapter[] = [];
  for (const c of existing.chapters) {
    for (const s of c.subchapters) {
      if (claimedSubs.has(s.id)) continue;
      const archive = shouldArchive(s.sources);
      if (archive && !s.archived) report.archived.push(s.id);
      leftoverSubs.push({ ...s, archived: s.archived || archive });
    }
  }

  for (const c of existing.chapters) {
    const target = resultChapters.find((r) => r.id === c.id);
    const orphans = leftoverSubs.filter((s) => s.chapterId === c.id);
    if (target) {
      // Gearchiveerde subs blijven onder hun hoofdstuk hangen (onzichtbaar in de UI).
      target.subchapters.push(...orphans.map((s, i) => ({ ...s, order: target.subchapters.length + i })));
    } else {
      const archive = shouldArchive([c.source]) || orphans.every((s) => s.archived);
      if (archive && !c.archived) report.archived.push(c.id);
      resultChapters.push({ ...c, archived: c.archived || archive, order: resultChapters.length, subchapters: orphans });
    }
  }

  return {
    ...report,
    course: { ...existing, chapters: resultChapters, lastSyncedAt: nowIso },
  };
}
