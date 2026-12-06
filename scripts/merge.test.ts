/**
 * Tests voor de ID-behoudende merge. Draai met: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeCourse, type IncomingChapter } from "../src/lib/merge";
import type { Course } from "../src/lib/schema";

const notion = (id: string) => ({ kind: "notion" as const, pageId: "page", notionBlockId: id });

const base: IncomingChapter[] = [
  {
    title: "Externe analyse",
    source: notion("h1-a"),
    subchapters: [
      { title: "PESTEL", source: notion("h2-a1"), keyTerms: [], blocks: [{ type: "paragraph", text: "v1" }] },
      { title: "Vijfkrachtenmodel", source: notion("h2-a2"), keyTerms: [], blocks: [{ type: "paragraph", text: "v1" }] },
    ],
  },
];

const empty: Course = {
  id: "test", title: "Test", description: "", chapters: [], lastSyncedAt: null, schemaVersion: 1,
};

test("eerste sync maakt slugs aan op basis van titels", () => {
  const r = mergeCourse(empty, base);
  assert.deepEqual(r.course.chapters.map((c) => c.id), ["externe-analyse"]);
  assert.deepEqual(r.course.chapters[0].subchapters.map((s) => s.id), ["pestel", "vijfkrachtenmodel"]);
  assert.deepEqual(r.needsQuestions, ["pestel", "vijfkrachtenmodel"]);
});

test("hernoemen in Notion behoudt het id (match op block-ID)", () => {
  const first = mergeCourse(empty, base).course;
  const renamed = structuredClone(base);
  renamed[0].title = "Omgevingsanalyse";
  renamed[0].subchapters[0].title = "PESTEL-analyse (macro)";
  const r = mergeCourse(first, renamed);
  assert.equal(r.course.chapters[0].id, "externe-analyse");
  assert.equal(r.course.chapters[0].subchapters[0].id, "pestel");
  assert.equal(r.course.chapters[0].subchapters[0].title, "PESTEL-analyse (macro)");
});

test("ongewijzigde inhoud => geen nieuwe vragen; gewijzigde inhoud => wel", () => {
  const first = mergeCourse(empty, base).course;
  const same = mergeCourse(first, base);
  assert.deepEqual(same.needsQuestions, []);
  assert.deepEqual(same.unchanged.sort(), ["pestel", "vijfkrachtenmodel"]);

  const edited = structuredClone(base);
  edited[0].subchapters[1].blocks = [{ type: "paragraph", text: "v2" }];
  const r = mergeCourse(first, edited);
  assert.deepEqual(r.needsQuestions, ["vijfkrachtenmodel"]);
});

test("verwijderd in Notion => gearchiveerd, niet weg; terugzetten => zelfde id", () => {
  const first = mergeCourse(empty, base).course;
  const removed = structuredClone(base);
  removed[0].subchapters.pop();
  const r = mergeCourse(first, removed);
  const sub = r.course.chapters[0].subchapters.find((s) => s.id === "vijfkrachtenmodel");
  assert.ok(sub, "subhoofdstuk moet nog bestaan");
  assert.equal(sub.archived, true);
  assert.deepEqual(r.archived, ["vijfkrachtenmodel"]);

  const back = mergeCourse(r.course, base);
  const restored = back.course.chapters[0].subchapters.find((s) => s.id === "vijfkrachtenmodel");
  assert.equal(restored?.archived, false);
  assert.ok(back.restored.includes("vijfkrachtenmodel"));
});

test("verplaatsen naar ander hoofdstuk behoudt id", () => {
  const twoCh = structuredClone(base);
  twoCh.push({ title: "Interne analyse", source: notion("h1-b"), subchapters: [] });
  const first = mergeCourse(empty, twoCh).course;
  const moved = structuredClone(twoCh);
  const [pestel] = moved[0].subchapters.splice(0, 1);
  moved[1].subchapters.push(pestel);
  const r = mergeCourse(first, moved);
  const ch2 = r.course.chapters.find((c) => c.id === "interne-analyse")!;
  assert.equal(ch2.subchapters[0].id, "pestel");
  assert.equal(ch2.subchapters[0].chapterId, "interne-analyse");
});

test("foto-notities blijven behouden bij Notion-merge", () => {
  const first = mergeCourse(empty, base).course;
  first.chapters[0].subchapters[0].blocks.push({ type: "photoNote", file: "raw-notes/photos/a.jpg", transcription: "hand" });
  first.chapters[0].subchapters[0].sources.push({ kind: "photo", file: "raw-notes/photos/a.jpg", sha256: "abc" });
  const r = mergeCourse(first, base);
  const s = r.course.chapters[0].subchapters[0];
  assert.ok(s.blocks.some((b) => b.type === "photoNote"));
  assert.ok(s.sources.some((x) => x.kind === "photo"));
});

test("dubbele titels krijgen unieke slugs", () => {
  const dup = structuredClone(base);
  dup[0].subchapters.push({ title: "PESTEL", source: notion("h2-a3"), keyTerms: [], blocks: [] });
  const r = mergeCourse(empty, dup);
  assert.deepEqual(r.course.chapters[0].subchapters.map((s) => s.id), ["pestel", "vijfkrachtenmodel", "pestel-2"]);
});

test("mock/handmatige items blijven staan tenzij archiveNonNotion", () => {
  const withMock: Course = {
    ...empty,
    chapters: [{
      id: "mock-h", title: "Mock", order: 0, summary: "", archived: false, source: { kind: "manual" },
      subchapters: [{ id: "mock-s", chapterId: "mock-h", title: "Mock sub", order: 0, summary: "", blocks: [], keyTerms: [], sources: [{ kind: "manual" }], contentHash: "x", updatedAt: "", archived: false }],
    }],
  };
  const kept = mergeCourse(withMock, base);
  assert.equal(kept.course.chapters.find((c) => c.id === "mock-h")?.archived, false);
  const dropped = mergeCourse(withMock, base, { archiveNonNotion: true });
  assert.equal(dropped.course.chapters.find((c) => c.id === "mock-h")?.archived, true);
});
