/**
 * Data voor pagina's: markeert de render expliciet als per-request
 * (voortgang verandert continu, dus nooit statisch prerenderen).
 */
import { connection } from "next/server";
import { readCourse, readQuestions, readSyncState } from "./data";
import { loadProgress } from "./progress-store";

export async function getData() {
  await connection();
  const [course, bank, progress, syncState] = await Promise.all([readCourse(), readQuestions(), loadProgress(), readSyncState()]);
  return { course, questions: bank.questions, progress, syncState };
}

/** Seed voor willekeurige volgordes; alleen na connection() aanroepen. */
export async function requestSeed() {
  await connection();
  return Date.now();
}
