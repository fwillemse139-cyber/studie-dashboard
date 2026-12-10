import { AttemptBodySchema, CfaUnavailableError, recordAttempt } from "@/lib/cfa";

/** Eén beantwoorde CFA-vraag opslaan in `attempts` (RLS: alleen eigen rijen). */
export async function POST(request: Request) {
  const parsed = AttemptBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Ongeldig antwoord", details: parsed.error.issues }, { status: 400 });
  }
  try {
    const result = await recordAttempt(parsed.data);
    if (!result) return Response.json({ error: "Onbekende vraag" }, { status: 404 });
    return Response.json(result);
  } catch (e) {
    if (e instanceof CfaUnavailableError) return Response.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
