"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Status = { kind: "idle" } | { kind: "running" } | { kind: "done"; summary: string } | { kind: "error"; message: string };

function relative(iso: string | null) {
  if (!iso) return "nog nooit gesynchroniseerd";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "zojuist gesynchroniseerd";
  if (min < 60) return `${min} min geleden gesynchroniseerd`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} uur geleden gesynchroniseerd`;
  return `${Math.round(h / 24)} dagen geleden gesynchroniseerd`;
}

export function SyncButton({ lastSyncedAt }: { lastSyncedAt: string | null }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function run() {
    setStatus({ kind: "running" });
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const body = (await res.json()) as { ok: boolean; log: string[]; error?: string; message?: string };
      if (!res.ok || !body.ok) throw new Error(body.error ?? body.log.at(-1) ?? "Onbekende fout");
      if (body.message) {
        setStatus({ kind: "done", summary: body.message });
        return;
      }
      const summary = body.log.filter((l) => /^(Merge|Foto's: \d+ verwerkt|Notion overgeslagen)/.test(l)).join(" · ");
      setStatus({ kind: "done", summary: summary || "Alles is bijgewerkt." });
      router.refresh();
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }

  return (
    <div>
      <button
        onClick={run}
        disabled={status.kind === "running"}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-2 disabled:opacity-60"
      >
        <RefreshCw className={`size-4 ${status.kind === "running" ? "animate-spin" : ""}`} aria-hidden />
        {status.kind === "running" ? "Synchroniseren…" : "Sync nu"}
      </button>
      <p className="mt-1.5 px-1 text-xs leading-snug text-ink-faint" aria-live="polite">
        {status.kind === "done" && status.summary}
        {status.kind === "error" && <span className="text-red">Sync mislukt: {status.message}</span>}
        {(status.kind === "idle" || status.kind === "running") && relative(lastSyncedAt)}
      </p>
    </div>
  );
}
