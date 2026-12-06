/**
 * Gehoste modus (meerdere accounts, voortgang in Supabase) staat aan zodra
 * de Supabase-variabelen gezet zijn. Zonder die variabelen draait alles
 * lokaal met data/progress.json, precies zoals in fase 1.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const isHosted = () => Boolean(SUPABASE_URL && SUPABASE_KEY);
