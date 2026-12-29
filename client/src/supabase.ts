// Cliente Supabase (Auth + Postgres + Storage + Edge Functions).
// Usa exclusivamente a chave pública (publishable key); toda a proteção
// de leitura e escrita fica garantida por Row Level Security (RLS).

import { createClient } from "@supabase/supabase-js";

declare const __SUPABASE_URL__: string | undefined;
declare const __SUPABASE_PUBLISHABLE_KEY__: string | undefined;

const envUrl =
  (typeof __SUPABASE_URL__ === "string" && __SUPABASE_URL__) ||
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: Record<string, string | undefined> }).env
      ?.VITE_SUPABASE_URL) ||
  "";
const envKey =
  (typeof __SUPABASE_PUBLISHABLE_KEY__ === "string" &&
    __SUPABASE_PUBLISHABLE_KEY__) ||
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: Record<string, string | undefined> }).env
      ?.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  "";

export const SUPABASE_URL = envUrl.trim();
export const SUPABASE_PUBLISHABLE_KEY = envKey.trim();

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY,
);

export const supabase = createClient(
  SUPABASE_URL || "https://placeholder.supabase.co",
  SUPABASE_PUBLISHABLE_KEY || "placeholder-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "meus-jogos-zerados-auth",
    },
  },
);
