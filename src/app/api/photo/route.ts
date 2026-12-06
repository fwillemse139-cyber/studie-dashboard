import { promises as fs } from "node:fs";
import path from "node:path";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/** Serveert foto's uit raw-notes/photos/ (en nergens anders vandaan). */
export async function GET(request: Request) {
  const file = new URL(request.url).searchParams.get("file") ?? "";
  const root = path.join(process.cwd(), "raw-notes", "photos");
  const abs = path.resolve(/*turbopackIgnore: true*/ process.cwd(), file);
  const type = TYPES[path.extname(abs).toLowerCase()];

  // Path traversal voorkomen: alleen bestanden binnen raw-notes/photos.
  if (!type || !abs.startsWith(root + path.sep)) {
    return new Response("Niet toegestaan", { status: 400 });
  }
  try {
    const buf = await fs.readFile(abs);
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" } });
  } catch {
    return new Response("Foto niet gevonden", { status: 404 });
  }
}
