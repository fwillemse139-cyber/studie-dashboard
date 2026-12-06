import { Fragment } from "react";

/**
 * Rendert ons inline-formaat: **vet** en ==markering== (kernbegrip).
 * Bewust minimaal: geen HTML uit data, dus geen XSS-risico.
 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(==.+?==|\*\*.+?\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => {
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

export const stripMarkup = (t: string) => t.replace(/==|\*\*/g, "");
