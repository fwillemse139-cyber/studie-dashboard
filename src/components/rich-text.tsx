import { Fragment } from "react";
import { Math } from "./math";

/**
 * Renders our inline format: **bold**, ==highlight== (key term) and
 * \(inline formula\) (LaTeX, rendered with KaTeX).
 * Deliberately minimal: no HTML from data, so no XSS risk (KaTeX escapes its input).
 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\\\(.+?\\\)|==.+?==|\*\*.+?\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("\\(") && p.endsWith("\\)")) {
          return <Math key={i} tex={p.slice(2, -2)} />;
        }
        if (p.startsWith("==") && p.endsWith("==")) {
          return (
            <mark key={i} className="marker bg-transparent">
              <RichText text={p.slice(2, -2)} />
            </mark>
          );
        }
        if (p.startsWith("**") && p.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold">
              <RichText text={p.slice(2, -2)} />
            </strong>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

export const stripMarkup = (t: string) => t.replace(/==|\*\*/g, "").replace(/\\\(|\\\)/g, "");
