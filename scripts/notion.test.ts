import { test } from "node:test";
import assert from "node:assert/strict";
import type { Client } from "@notionhq/client";
import { fetchNotionCourse } from "./pipeline/notion";
import type { AssetSink } from "./pipeline/assets";

const rt = (text: string, bold = false) => ({
  type: "text", plain_text: text, href: null, text: { content: text, link: null },
  annotations: { bold, italic: false, strikethrough: false, underline: false, code: false, color: "default" },
});
let n = 0;
const block = (type: string, data: object, has_children = false) => ({
  object: "block", id: `b${++n}`, type, has_children, last_edited_time: "2026-11-10T00:00:00.000Z", [type]: data,
});
const page = (title: string, id: string) => ({ ...block("child_page", { title }, true), id });
const image = () => block("image", { type: "file", file: { url: `https://files.example/space/${n}/image.png?sig=x` }, caption: [] });

/** Nabootsing van de CFA-pagina: onderwerp -> modules -> vette titels + formule-afbeeldingen. */
function fakeClient(): Client {
  const tree: Record<string, object[]> = {
    root: [page("Quantitative Data", "quant"), page("Economics ", "econ"), block("paragraph", { rich_text: [rt("Flo")] }), page("Pyhton codes", "py")],
    quant: [page("1: Rates and Returns", "m1"), page("2: Time Value of Money in Finance", "m2")],
    econ: [page("1: Firms and Market Structures", "e1")],
    m1: [
      block("heading_1", { rich_text: [rt("Module 1", true)] }),
      block("paragraph", { rich_text: [rt("Internal Rate of Return", true)] }),
      image(),
      block("paragraph", { rich_text: [rt("Continuous Compounding", true)] }),
      block("paragraph", { rich_text: [rt("FV=PVe")] }),
    ],
    m2: [block("paragraph", { rich_text: [rt("Present value of a perpetuity", true)] }), image()],
    e1: [block("paragraph", { rich_text: [rt("Perfect competition has many firms.")] })],
    py: [block("paragraph", { rich_text: [rt("print('hoi')")] })],
  };
  return {
    pages: { retrieve: async () => ({ object: "page", properties: { title: { type: "title", title: [rt("CFA Level 1")] } } }) },
    blocks: { children: { list: async ({ block_id }: { block_id: string }) => ({ object: "list", results: tree[block_id] ?? [], has_more: false, next_cursor: null }) } },
  } as unknown as Client;
}

const assets: AssetSink = { save: async (id) => `/notion-images/${id}.png` };

test("CFA-structuur: onderwerpen -> modules, vette titels + formules worden kernbegrippen", async () => {
  const logs: string[] = [];
  const course = await fetchNotionCourse({ rootPageId: "root", log: (m) => logs.push(m), assets, exclude: ["Pyhton codes"], client: fakeClient() });

  assert.equal(course.title, "CFA Level 1");
  assert.deepEqual(course.chapters.map((c) => c.title), ["Quantitative Data", "Economics"]);
  assert.deepEqual(course.chapters[0].subchapters.map((s) => s.title), ["1: Rates and Returns", "2: Time Value of Money in Finance"]);

  const m1 = course.chapters[0].subchapters[0];
  assert.equal(m1.source.kind === "notion" && m1.source.notionBlockId, "m1");
  assert.ok(m1.blocks.some((b) => b.type === "image"));
  const terms = Object.fromEntries(m1.keyTerms.map((k) => [k.term, k]));
  assert.ok(!("Module 1" in terms), "'Module 1' is geen begrip");
  assert.match(terms["Internal Rate of Return"].image ?? "", /^\/notion-images\//);
  assert.equal(terms["Continuous Compounding"].definition, "FV=PVe");
  assert.ok(logs.some((l) => l.includes("Pyhton codes") && l.includes("overgeslagen")));
});

test("inline Notion equations become \\( \\) formula markup", async () => {
  const { richTextToString } = await import("./pipeline/notion");
  const rt = [
    { type: "text", plain_text: "Full price is ", annotations: { bold: false, color: "default" } },
    { type: "equation", plain_text: "PV + AI", equation: { expression: "PV^{full} = PV + AI" }, annotations: { bold: false, color: "default" } },
  ] as unknown as Parameters<typeof richTextToString>[0];
  assert.equal(richTextToString(rt), "Full price is \\(PV^{full} = PV + AI\\)");
});
