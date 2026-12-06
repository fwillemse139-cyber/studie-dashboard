import { execFile } from "node:child_process";
import path from "node:path";

/**
 * "Sync nu"-knop: draait exact hetzelfde script als `npm run sync`, zodat
 * er maar één pipeline bestaat. Alleen bedoeld voor lokaal gebruik.
 */
export async function POST() {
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
