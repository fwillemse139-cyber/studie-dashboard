import katex from "katex";

/**
 * Renders LaTeX with KaTeX (server and client). If a formula cannot be parsed,
 * the original source is shown with a visible note instead of being hidden or
 * silently rewritten.
 */
export function Math({ tex, display = false, label }: { tex: string; display?: boolean; label?: string }) {
  let html: string | null = null;
  try {
    html = katex.renderToString(tex, { displayMode: display, throwOnError: true, output: "htmlAndMathml", strict: "ignore" });
  } catch {
    html = null;
  }

  if (html === null) {
    return (
      <span className={display ? "my-2 block" : "inline"}>
        <code className="rounded bg-amber-soft px-1.5 py-0.5 font-mono text-[0.9em] text-ink">{tex}</code>
        <span className="ml-1.5 text-xs text-amber">(formula could not be rendered; shown as written)</span>
      </span>
    );
  }

  if (display) {
    return (
      <div
        className="formula-block overflow-x-auto py-1 text-ink"
        role="math"
        aria-label={label ?? tex}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return <span className="formula-inline" dangerouslySetInnerHTML={{ __html: html }} />;
}
