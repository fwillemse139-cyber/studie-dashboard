import type { MasteryTone } from "@/lib/mastery";

/** Client-veilige kleurmapping (zonder server-only imports). */
export const toneDot: Record<MasteryTone, string> = {
  strong: "bg-green",
  ok: "bg-pen",
  shaky: "bg-amber",
  weak: "bg-red",
  new: "bg-line ring-1 ring-ink-faint/40",
};
