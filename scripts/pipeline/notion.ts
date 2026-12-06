/**
 * Notion -> IncomingChapter[]
 *
 * Herkende structuur op de rootpagina (NOTION_ROOT_PAGE_ID):
 *   - Heading 1          -> Hoofdstuk
 *   - Heading 2          -> Subhoofdstuk
 *   - Heading 3          -> tussenkop binnen de lesstof
 *   - paragraaf / lijst / callout / quote / tabel / toggle -> theorieblokken
 *   - Subpagina (child_page) -> Hoofdstuk; H1 én H2 daarbinnen -> subhoofdstukken
 *
 * Kernbegrippen: tekst die in Notion **geel gemarkeerd** is (achtergrondkleur
 * geel) wordt een kernbegrip; de zin eromheen wordt de voorlopige definitie.
 * De AI-stap kan die definities later aanscherpen.
 */
import { Client, collectPaginatedAPI, isFullBlock } from "@notionhq/client";
import type { BlockObjectResponse, RichTextItemResponse } from "@notionhq/client";
import type { IncomingChapter, IncomingSubchapter } from "../../src/lib/merge";
import type { KeyTerm, TheoryBlock } from "../../src/lib/schema";

type Log = (msg: string) => void;

/** Rich text -> string met **vet** en ==markering== (ons inline-formaat). */
export function richTextToString(rt: RichTextItemResponse[]): string {
  return rt
    .map((t) => {
      let s = t.plain_text;
      if (!s.trim()) return s;
      const { bold, color } = t.annotations;
      if (color === "yellow_background" || color === "orange_background") s = `==${s}==`;
      else if (bold) s = `**${s}**`;
      return s;
    })
    .join("");
}

const plain = (rt: RichTextItemResponse[]) => rt.map((t) => t.plain_text).join("");

async function children(client: Client, blockId: string): Promise<BlockObjectResponse[]> {
  const all = await collectPaginatedAPI(client.blocks.children.list, { block_id: blockId });
  return all.filter(isFullBlock);
}

/** Zet een reeks inhoudsblokken (zonder H1/H2) om naar TheoryBlocks. */
async function toTheoryBlocks(client: Client, blocks: BlockObjectResponse[], log: Log): Promise<TheoryBlock[]> {
  const out: TheoryBlock[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (list) out.push({ type: "list", ordered: list.ordered, items: list.items });
    list = null;
  };

  for (const b of blocks) {
    if (b.type === "bulleted_list_item" || b.type === "numbered_list_item") {
      const ordered = b.type === "numbered_list_item";
      const rt = b.type === "bulleted_list_item" ? b.bulleted_list_item.rich_text : b.numbered_list_item.rich_text;
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push(richTextToString(rt));
      continue;
    }
    flush();

    switch (b.type) {
      case "paragraph": {
        const text = richTextToString(b.paragraph.rich_text);
        if (text.trim()) out.push({ type: "paragraph", text });
        break;
      }
      case "heading_3":
        out.push({ type: "heading", text: plain(b.heading_3.rich_text) });
        break;
      case "callout": {
        const emoji = b.callout.icon?.type === "emoji" ? b.callout.icon.emoji : "";
        const tone = emoji === "⚠️" ? "warning" : emoji === "💡" ? "tip" : emoji === "📌" ? "example" : "info";
        out.push({ type: "callout", tone, text: richTextToString(b.callout.rich_text) });
        break;
      }
      case "quote":
        out.push({ type: "callout", tone: "info", text: richTextToString(b.quote.rich_text) });
        break;
      case "toggle": {
        // Toggle = titel + uitklapinhoud; we nemen de inhoud plat op.
        out.push({ type: "heading", text: plain(b.toggle.rich_text) });
        if (b.has_children) out.push(...(await toTheoryBlocks(client, await children(client, b.id), log)));
        break;
      }
      case "table": {
        const rows = (await children(client, b.id))
          .filter((r): r is Extract<BlockObjectResponse, { type: "table_row" }> => r.type === "table_row")
          .map((r) => r.table_row.cells.map((c) => richTextToString(c)));
        if (rows.length) {
          const [headers, ...body] = b.table.has_column_header ? rows : [rows[0].map(() => ""), ...rows];
          out.push({ type: "table", headers, rows: body });
        }
        break;
      }
      case "divider":
      case "table_of_contents":
      case "breadcrumb":
        break;
      default:
        log(`  · Bloktype '${b.type}' overgeslagen (nog niet ondersteund)`);
    }
  }
  flush();
  return out;
}

/** Haal kernbegrippen uit ==markeringen==; definitie = de omringende zin. */
export function extractKeyTerms(blocks: TheoryBlock[]): KeyTerm[] {
  const terms = new Map<string, string>();
  const texts = blocks.flatMap((b) =>
    b.type === "paragraph" || b.type === "callout" ? [b.text] : b.type === "list" ? b.items : [],
  );
  for (const text of texts) {
    for (const match of text.matchAll(/==(.+?)==/g)) {
      const term = match[1].trim();
      const key = term.toLowerCase();
      if (terms.has(key)) continue;
      const sentence =
        text
          .split(/(?<=[.!?])\s+/)
          .find((s) => s.includes(match[0]))
          ?.replace(/==|\*\*/g, "")
          .trim() ?? "";
      terms.set(key, `${term}\u0000${sentence}`);
    }
  }
  return [...terms.values()].map((v) => {
    const [term, definition] = v.split("\u0000");
    return { term: term.charAt(0).toUpperCase() + term.slice(1), definition };
  });
}

function firstSentences(blocks: TheoryBlock[], max = 2): string {
  const p = blocks.find((b) => b.type === "paragraph");
  if (!p || p.type !== "paragraph") return "";
  return p.text.replace(/==|\*\*/g, "").split(/(?<=[.!?])\s+/).slice(0, max).join(" ");
}

interface Section {
  title: string;
  blockId: string;
  body: BlockObjectResponse[];
}

/** Splits een blokkenlijst op een bepaald kopniveau. Inhoud vóór de eerste kop -> `intro`. */
function splitBy(blocks: BlockObjectResponse[], level: "heading_1" | "heading_2") {
  const intro: BlockObjectResponse[] = [];
  const sections: Section[] = [];
  for (const b of blocks) {
    if (b.type === level) {
      const rt = level === "heading_1" ? (b as Extract<BlockObjectResponse, { type: "heading_1" }>).heading_1.rich_text
        : (b as Extract<BlockObjectResponse, { type: "heading_2" }>).heading_2.rich_text;
      sections.push({ title: plain(rt).trim(), blockId: b.id, body: [] });
    } else if (sections.length) sections[sections.length - 1].body.push(b);
    else intro.push(b);
  }
  return { intro, sections };
}

async function buildSubchapters(
  client: Client, pageId: string, blocks: BlockObjectResponse[], log: Log,
): Promise<IncomingSubchapter[]> {
  const { sections } = splitBy(blocks, "heading_2");
  const subs: IncomingSubchapter[] = [];
  for (const s of sections) {
    const theory = await toTheoryBlocks(client, s.body, log);
    subs.push({
      title: s.title,
      summary: firstSentences(theory),
      blocks: theory,
      keyTerms: extractKeyTerms(theory),
      source: { kind: "notion", pageId, notionBlockId: s.blockId, url: `https://www.notion.so/${pageId.replace(/-/g, "")}#${s.blockId.replace(/-/g, "")}` },
    });
  }
  return subs;
}

export interface NotionCourse {
  title: string;
  chapters: IncomingChapter[];
}

/** Titel van de rootpagina (wordt de cursustitel in het dashboard). */
async function pageTitle(client: Client, pageId: string): Promise<string> {
  const page = await client.pages.retrieve({ page_id: pageId });
  if (!("properties" in page)) return "";
  for (const prop of Object.values(page.properties)) {
    if (prop.type === "title") return plain(prop.title).trim();
  }
  return "";
}

export async function fetchNotionCourse(opts: { apiKey: string; rootPageId: string; log: Log }): Promise<NotionCourse> {
  const client = new Client({ auth: opts.apiKey });
  const { rootPageId, log } = opts;
  const title = await pageTitle(client, rootPageId);
  const rootBlocks = await children(client, rootPageId);
  log(`Notion: ${rootBlocks.length} blokken op de rootpagina`);

  const chapters: IncomingChapter[] = [];

  // 1) H1-secties op de rootpagina
  const { sections } = splitBy(rootBlocks.filter((b) => b.type !== "child_page"), "heading_1");
  for (const s of sections) {
    const intro = splitBy(s.body, "heading_2").intro;
    const introBlocks = await toTheoryBlocks(client, intro, log);
    chapters.push({
      title: s.title,
      summary: firstSentences(introBlocks, 3),
      source: { kind: "notion", pageId: rootPageId, notionBlockId: s.blockId },
      subchapters: await buildSubchapters(client, rootPageId, s.body, log),
    });
  }

  // 2) Subpagina's als hoofdstuk
  for (const b of rootBlocks) {
    if (b.type !== "child_page") continue;
    const pageBlocks = await children(client, b.id);
    // Binnen een subpagina tellen zowel H1 als H2 als subhoofdstuk.
    const normalised = pageBlocks.map((x) =>
      x.type === "heading_1" ? ({ ...x, type: "heading_2", heading_2: x.heading_1 } as unknown as BlockObjectResponse) : x,
    );
    const intro = await toTheoryBlocks(client, splitBy(normalised, "heading_2").intro, log);
    chapters.push({
      title: b.child_page.title,
      summary: firstSentences(intro, 3),
      source: { kind: "notion", pageId: b.id, notionBlockId: b.id, lastEditedAt: b.last_edited_time },
      subchapters: await buildSubchapters(client, b.id, normalised, log),
    });
  }

  const databases = rootBlocks.filter((b) => b.type === "child_database").length;
  if (databases) log(`Notion: ${databases} database(s) op de rootpagina overgeslagen (alleen pagina's en koppen worden gelezen)`);
  log(`Notion: '${title}': ${chapters.length} hoofdstukken, ${chapters.reduce((n, c) => n + c.subchapters.length, 0)} subhoofdstukken herkend`);
  return { title, chapters };
}
