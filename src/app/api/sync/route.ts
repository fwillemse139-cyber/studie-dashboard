import { execFile } from "node:child_process";
import path from "node:path";
import { isHosted } from "@/lib/supabase/config";

/**
 * "Sync nu"-knop: draait exact hetzelfde script als `npm run sync`, zodat
 * er maar één pipeline bestaat. Online (Vercel) kan dat niet: daar start de
 * knop de GitHub Action "Sync", die de nieuwe lesstof commit en zo een
 * nieuwe deploy triggert.
 */
export async function POST() {
  if (isHosted()) return dispatchWorkflow();

  const cwd = process.cwd();
  const tsx = path.join(cwd, "node_modules", ".bin", process.platform === "win32" ? "tsx.cmd" : "tsx");

  const { code, stdout, stderr } = await new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
    execFile(tsx, ["scripts/sync.ts"], { cwd, timeout: 5 * 60_000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ code: err ? (typeof err.code === "number" ? err.code : 1) : 0, stdout, stderr });
    });
  });

  const log = stdout.split("\n").map((l) => l.trimEnd()).filter(Boolean);
  if (code !== 0) {
    return Response.json({ ok: false, log, error: log.at(-1) ?? stderr.split("\n")[0] ?? "Sync mislukt" }, { status: 500 });
  }
  return Response.json({ ok: true, log });
}

async function dispatchWorkflow() {
  const token = process.env.GITHUB_SYNC_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo) {
    return Response.json({
      ok: true,
      log: [],
      message: "De lesstof wordt automatisch elke 6 uur gesynchroniseerd.",
    });
  }
  const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/sync.yml/dispatches`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    body: JSON.stringify({ ref: "main" }),
  });
  if (!res.ok) {
    return Response.json({ ok: false, log: [], error: `GitHub weigerde de sync (${res.status})` }, { status: 502 });
  }
  return Response.json({
    ok: true,
    log: [],
    message: "Sync gestart. Nieuwe lesstof staat er over een paar minuten; ververs dan de pagina.",
  });
}
