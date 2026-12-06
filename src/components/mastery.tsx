import Link from "next/link";
import { masteryBand, type MasteryTone } from "@/lib/mastery";
import type { Subchapter, SubchapterMastery } from "@/lib/schema";

export const toneClasses: Record<MasteryTone, { fill: string; soft: string; text: string }> = {
  strong: { fill: "bg-green", soft: "bg-green-soft", text: "text-green" },
  ok: { fill: "bg-pen", soft: "bg-pen-soft", text: "text-pen" },
  shaky: { fill: "bg-amber", soft: "bg-amber-soft", text: "text-amber" },
  weak: { fill: "bg-red", soft: "bg-red-soft", text: "text-red" },
  new: { fill: "bg-ink-faint", soft: "bg-surface-2", text: "text-ink-faint" },
};

export function MasteryPill({ m }: { m: SubchapterMastery | undefined }) {
  const band = masteryBand(m);
  const t = toneClasses[band.tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${t.soft} ${t.text}`}>
      <span className={`size-1.5 rounded-full ${t.fill}`} aria-hidden />
      {band.tone === "new" ? band.label : `${m!.score}% · ${band.label}`}
    </span>
  );
}

export function MasteryBar({ value, tone, className = "" }: { value: number; tone: MasteryTone; className?: string }) {
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-surface-2 ${className}`}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full ${toneClasses[tone].fill} transition-[width] duration-500`} style={{ width: `${Math.max(value, 2)}%` }} />
    </div>
  );
}

/**
 * De beheersingsstrook: elk subhoofdstuk een markeerstiftstreep die
 * inkleurt naar beheersing. Het herkenbare element van de app.
 */
export function MasteryStrip({
  subs,
  mastery,
  animate = false,
  size = "lg",
}: {
  subs: Subchapter[];
  mastery: Record<string, SubchapterMastery>;
  animate?: boolean;
  size?: "lg" | "sm";
}) {
  return (
    <ol className={`flex w-full ${size === "lg" ? "gap-1.5" : "gap-1"}`} aria-label="Beheersing per subhoofdstuk">
      {subs.map((s, i) => {
        const m = mastery[s.id];
        const band = masteryBand(m);
        const score = m?.score ?? 0;
        return (
          <li key={s.id} className="min-w-0 flex-1">
            <Link
              href={`/leren/${s.chapterId}/${s.id}`}
              className={`group relative block overflow-hidden rounded-[3px] bg-surface-2 ${size === "lg" ? "h-9" : "h-2.5"}`}
              title={`${s.title}: ${band.tone === "new" ? "nog niet geoefend" : `${score}%`}`}
            >
              <span
                className={`absolute inset-y-0 left-0 ${toneClasses[band.tone].fill} ${animate ? "stroke-in" : ""} opacity-90 group-hover:opacity-100`}
                style={{ width: `${band.tone === "new" ? 0 : Math.max(score, 4)}%`, animationDelay: animate ? `${i * 70}ms` : undefined }}
              />
              <span className="sr-only">
                {s.title}: {band.label}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
