import { localBackend } from "./local";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

const hasSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/** Supabase when configured, otherwise the browser-only local store. */
export const backend: Backend = hasSupabase ? supabaseBackend : localBackend;
export * from "./types";
