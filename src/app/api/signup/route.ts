import { z } from "zod";
import { isHosted } from "@/lib/supabase/config";
import { createAdmin } from "@/lib/supabase/server";

const BodySchema = z.object({
  email: z.email().transform((e) => e.trim().toLowerCase()),
  password: z.string().min(8, "Choose a password of at least 8 characters").max(72),
});

/**
 * Account aanmaken, alleen voor e-mailadressen op de toegangslijst
 * (tabel `allowed_emails`). Daarna logt de browser zelf in.
 * De database weigert niet-toegestane adressen ook nog via een trigger.
 */
export async function POST(request: Request) {
  if (!isHosted()) return Response.json({ error: "Accounts are only needed in the online version." }, { status: 404 });

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { email, password } = parsed.data;

  let admin: ReturnType<typeof createAdmin>;
  try {
    admin = createAdmin();
  } catch {
    return Response.json({ error: "The server is missing SUPABASE_SECRET_KEY. Set it in Vercel." }, { status: 500 });
  }
  const { data: allowed, error: lookupError } = await admin.from("allowed_emails").select("email").eq("email", email).maybeSingle();
  if (lookupError) return Response.json({ error: "The access list could not be checked." }, { status: 500 });
  if (!allowed) {
    return Response.json({ error: "This email address is not on the access list. Ask the administrator to add you." }, { status: 403 });
  }

  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return Response.json(
      { error: exists ? "An account with this email address already exists. Sign in instead." : `Could not create the account: ${error.message}` },
      { status: exists ? 409 : 500 },
    );
  }
  return Response.json({ ok: true });
}
