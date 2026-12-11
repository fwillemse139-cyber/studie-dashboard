import { AlertTriangle, Info, Lightbulb, NotebookPen, PenLine } from "lucide-react";
import type { TheoryBlock } from "@/lib/schema";
import { Math } from "./math";
import { RichText } from "./rich-text";

const calloutStyle = {
  info: { icon: Info, cls: "border-pen/30 bg-pen-soft", iconCls: "text-pen" },
  tip: { icon: Lightbulb, cls: "border-green/30 bg-green-soft", iconCls: "text-green" },
  warning: { icon: AlertTriangle, cls: "border-red/30 bg-red-soft", iconCls: "text-red" },
  example: { icon: PenLine, cls: "border-line bg-surface-2", iconCls: "text-ink-soft" },
} as const;

export function TheoryBlocks({ blocks }: { blocks: TheoryBlock[] }) {
  return (
    <div className="prose-lesson space-y-5">
      {blocks.map((b, i) => (
        <Block key={i} block={b} />
      ))}
    </div>
  );
}

function Block({ block: b }: { block: TheoryBlock }) {
  switch (b.type) {
    case "paragraph":
      return (
        <p>
          <RichText text={b.text} />
        </p>
      );
    case "equation":
      return (
        <div className="rounded-xl border border-line bg-surface px-4 py-2 font-sans">
          <Math tex={b.latex} display />
        </div>
      );
    case "heading":
      return <h3 className="pt-2 font-sans text-xl font-semibold tracking-tight">{b.text}</h3>;
    case "list": {
      const Tag = b.ordered ? "ol" : "ul";
      return (
        <Tag className={`space-y-2 pl-6 ${b.ordered ? "list-decimal" : "list-disc"} marker:text-ink-faint`}>
          {b.items.map((it, i) => (
            <li key={i} className="pl-1">
              <RichText text={it} />
            </li>
          ))}
        </Tag>
      );
    }
    case "callout": {
      const s = calloutStyle[b.tone];
      const Icon = s.icon;
      return (
        <aside className={`flex gap-3 rounded-xl border px-4 py-3.5 font-sans text-[0.98rem] leading-relaxed ${s.cls}`}>
          <Icon className={`mt-0.5 size-5 shrink-0 ${s.iconCls}`} aria-hidden />
          <div>
            {b.title && <p className="font-semibold">{b.title}</p>}
            <p>
              <RichText text={b.text} />
            </p>
          </div>
        </aside>
      );
    }
    case "table":
      return (
        <div className="-mx-1 overflow-x-auto font-sans text-[0.95rem]">
          <table className="w-full border-collapse overflow-hidden rounded-xl border border-line text-left">
            {b.headers.some(Boolean) && (
              <thead className="bg-surface-2">
                <tr>
                  {b.headers.map((h, i) => (
                    <th key={i} className="border-b border-line px-3.5 py-2.5 font-semibold">
                      <RichText text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i} className="border-b border-line last:border-0 even:bg-surface-2/40">
                  {r.map((c, j) => (
                    <td key={j} className="px-3.5 py-2.5 align-top">
                      <RichText text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "image":
      return (
        <figure className="font-sans">
          <div className="overflow-x-auto rounded-xl border border-line bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- static image from Notion */}
            <img src={b.src} alt={b.caption || "Image from your Notion notes (often a formula). See the study guide above for a text version."} className="mx-auto max-h-[28rem] max-w-full" loading="lazy" />
          </div>
          {b.caption && <figcaption className="mt-1.5 text-sm text-ink-faint">{b.caption}</figcaption>}
        </figure>
      );
    case "photoNote":
      return <PhotoNote file={b.file} transcription={b.transcription} diagram={b.diagramDescription} />;
  }
}

function PhotoNote({ file, transcription, diagram }: { file: string; transcription: string; diagram?: string }) {
  const name = file.split("/").pop();
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-surface font-sans">
      <figcaption className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-sm text-ink-soft">
        <NotebookPen className="size-4" aria-hidden />
        Transcribed handwritten note
        <span className="ml-auto truncate text-ink-faint">{name}</span>
      </figcaption>
      <div className="grid gap-0 md:grid-cols-[minmax(0,15rem)_1fr]">
        <a
          href={`/api/photo?file=${encodeURIComponent(file)}`}
          target="_blank"
          rel="noreferrer"
          className="block border-b border-line bg-surface-2 md:border-r md:border-b-0"
          title="Open the original photo"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local, dynamic photo via API route */}
          <img
            src={`/api/photo?file=${encodeURIComponent(file)}`}
            alt={`Photo of handwritten note: ${name}`}
            className="h-56 w-full object-cover object-top md:h-full"
            loading="lazy"
          />
        </a>
        <div className="space-y-3 p-4">
          <p className="whitespace-pre-line font-serif text-[1.05rem] leading-relaxed">{transcription}</p>
          {diagram && (
            <p className="rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink-soft">
              <span className="font-medium text-ink">Diagram in the photo: </span>
              {diagram}
            </p>
          )}
        </div>
      </div>
    </figure>
  );
}
