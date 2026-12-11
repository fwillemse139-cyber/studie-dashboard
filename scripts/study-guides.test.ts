import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import katex from "katex";
import { GuideSchema } from "../src/lib/study";

const dir = path.join(process.cwd(), "data", "study");
const objectives = JSON.parse(readFileSync(path.join(dir, "objectives-en.json"), "utf8")) as Record<string, string[]>;
const files = readdirSync(path.join(dir, "guides")).filter((f) => f.endsWith(".json"));

/** All LaTeX in a guide: formula fields plus every \( ... \) inside text. */
function collectTex(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") {
    for (const m of value.matchAll(/\\\((.+?)\\\)/g)) out.push(m[1]);
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectTex(v, out));
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === "tex" && typeof v === "string") out.push(v);
      else collectTex(v, out);
    }
  }
  return out;
}

test("there are study guides", () => {
  assert.ok(files.length > 0);
});

for (const file of files) {
  test(`study guide ${file} is valid`, () => {
    const raw = JSON.parse(readFileSync(path.join(dir, "guides", file), "utf8"));
    const guide = GuideSchema.parse(raw);
    assert.equal(`${guide.module}.json`, file, "module code matches file name");
    assert.ok(objectives[guide.module]?.length, "module has objectives");

    for (const tex of collectTex(raw)) {
      assert.doesNotThrow(() => katex.renderToString(tex, { throwOnError: true, strict: "ignore" }), `renders: ${tex}`);
    }

    for (const c of guide.checks) {
      assert.ok(c.options.some((o) => o.key === c.answer), `answer ${c.answer} is one of the options`);
      assert.equal(new Set(c.options.map((o) => o.key)).size, c.options.length, "option keys are unique");
      if (c.objective) {
        const [mod, letter] = c.objective.split(".");
        assert.equal(mod, guide.module);
        assert.ok(letter.charCodeAt(0) - 97 < objectives[mod].length, `objective ${c.objective} exists`);
      }
    }
  });
}
