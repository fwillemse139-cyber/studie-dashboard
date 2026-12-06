/**
 * Data voor pagina's: markeert de render expliciet als per-request
 * (voortgang verandert continu, dus nooit statisch prerenderen).
 */
import { connection } from "next/server";
import { loadAll } from "./data";

export async function getData() {
  await connection();
  return loadAll();
}

/** Seed voor willekeurige volgordes; alleen na connection() aanroepen. */
export async function requestSeed() {
  await connection();
  return Date.now();
}
