import { z } from "zod";
import { isHosted } from "@/lib/supabase/config";
import { createAdmin } from "@/lib/supabase/server";

const BodySchema = z.object({
  email: z.email().transform((e) => e.trim().toLowerCase()),
  password: z.string().min(8, "Kies een wachtwoord van minstens 8 tekens").max(72),
});

/**
 * Account aanmaken, alleen voor e-mailadressen op de toegangslijst
 * (tabel `allowed_emails`). Daarna logt de browser zelf in.
 * De database weigert niet-toegestane adressen ook nog via een trigger.
 */
export async function POST(request: Request) {
  if (!isHosted()) return Response.json({ error: "Accounts zijn alleen nodig in de online versie." }, { status: 404 });

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Ongeldige invoer" }, { status: 400 });
  }
  const { email, password } = parsed.data;

  let admin: ReturnType<typeof createAdmin>;
  try {
    admin = createAdmin();
  } catch {
    return Response.json({ error: "De server mist SUPABASE_SECRET_KEY. Zet die in Vercel." }, { status: 500 });
  }
  const { data: allowed, error: lookupError } = await admin.from("allowed_emails").select("email").eq("email", email).maybeSingle();
  if (lookupError) return Response.json({ error: "Toegangslijst kon niet worden gecontroleerd." }, { status: 500 });
  if (!allowed) {
    return Response.json({ error: "Dit e-mailadres staat niet op de toegangslijst. Vraag de beheerder om je toe te voegen." }, { status: 403 });
  }

  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return Response.json(
      { error: exists ? "Er bestaat al een account met dit e-mailadres. Log in." : `Account aanmaken mislukt: ${error.message}` },
      { status: exists ? 409 : 500 },
    );
  }
  return Response.json({ ok: true });
}
