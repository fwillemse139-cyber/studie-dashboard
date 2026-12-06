/**
 * Voortgang per gebruiker. Lokaal: data/progress.json (één gebruiker).
 * Gehost: een rij per account in Supabase (`user_progress`, beveiligd met RLS),
 * zodat iedereen dezelfde lesstof ziet maar een eigen leerproces heeft.
 */
import { readProgress, writeProgress, emptyProgress, withProgressLock } from "./data";
import { UserProgressSchema, type UserProgress } from "./schema";
import { isHosted } from "./supabase/config";
import { createClient, getUser, type SessionUser } from "./supabase/server";

export class NotSignedInError extends Error {
  constructor() {
    super("Niet ingelogd");
  }
}

export async function currentUser(): Promise<SessionUser | null> {
  return isHosted() ? getUser() : null;
}

export async function loadProgress(): Promise<UserProgress> {
  if (!isHosted()) return readProgress();
  const user = await getUser();
  if (!user) throw new NotSignedInError();
  const supabase = await createClient();
  const { data, error } = await supabase.from("user_progress").select("data").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`Voortgang laden mislukt: ${error.message}`);
  if (!data) return emptyProgress();
  const parsed = UserProgressSchema.safeParse(data.data);
  return parsed.success ? parsed.data : emptyProgress();
}

/** Lees-wijzig-schrijf van de voortgang van de huidige gebruiker. */
export async function updateProgress<T>(fn: (p: UserProgress) => { progress: UserProgress; result: T }): Promise<T> {
  if (!isHosted()) {
    return withProgressLock(async () => {
      const { progress, result } = fn(await readProgress());
      await writeProgress(progress);
      return result;
    });
  }
  const user = await getUser();
  if (!user) throw new NotSignedInError();
  const supabase = await createClient();
  const { progress, result } = fn(await loadProgress());
  const { error } = await supabase
    .from("user_progress")
    .upsert({ user_id: user.id, data: UserProgressSchema.parse(progress), updated_at: new Date().toISOString() });
  if (error) throw new Error(`Voortgang opslaan mislukt: ${error.message}`);
  return result;
}
