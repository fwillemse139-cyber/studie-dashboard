import { z } from "zod";
import { readCourse } from "@/lib/data";
import { applySession } from "@/lib/mastery";
import { NotSignedInError, updateProgress } from "@/lib/progress-store";
import { AttemptResultSchema } from "@/lib/schema";

const BodySchema = z.object({
  scope: z.enum(["subchapter", "chapter", "smart", "flashcards"]),
  targetId: z.string().nullable(),
  startedAt: z.string(),
  answers: z
    .array(z.object({ questionId: z.string(), subchapterId: z.string(), chapterId: z.string(), result: AttemptResultSchema }))
    .min(1),
});

/** Verwerkt een afgeronde toets- of flashcardsessie in de voortgang van de gebruiker. */
export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Ongeldige sessie", details: parsed.error.issues }, { status: 400 });
  }

  // Alleen bestaande subhoofdstukken accepteren.
  const course = await readCourse();
  const known = new Set(course.chapters.flatMap((c) => c.subchapters.map((s) => s.id)));
  const answers = parsed.data.answers.filter((a) => known.has(a.subchapterId));

  try {
    const result = await updateProgress((progress) => {
      const before = Object.fromEntries(answers.map((a) => [a.subchapterId, progress.mastery[a.subchapterId]?.score ?? null]));
      const next = applySession(progress, { ...parsed.data, answers });
      const after = Object.fromEntries(answers.map((a) => [a.subchapterId, next.progress.mastery[a.subchapterId].score]));
      return { progress: next.progress, result: { session: next.session, before, after } };
    });
    return Response.json(result);
  } catch (e) {
    if (e instanceof NotSignedInError) return Response.json({ error: e.message }, { status: 401 });
    throw e;
  }
}
