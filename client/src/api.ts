// API do cliente conectada diretamente ao Supabase (Auth + Postgres + Storage + Edge Functions).
import { supabaseApi } from "./supabaseApi";

export const api = supabaseApi;

export type ApiResponse<
  A,
  K extends keyof A,
> = A[K] extends (...args: never[]) => Promise<infer R> ? R : never;

export type ApiRequest<
  A,
  K extends keyof A,
> = A[K] extends (args: infer Req) => Promise<unknown> ? Req : never;
