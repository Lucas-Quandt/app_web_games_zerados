import { handleSchedule } from "@vercel/schedules";

const DEFAULT_SUPABASE_URL = "https://saqopdrixlrqtnemdsmd.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_WAmgADaQklpf4wlThr3FeA_opwxL7KN";

export const POST = handleSchedule(async (metadata) => {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  ).replace(/\/+$/, "");

  const supabaseKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    DEFAULT_SUPABASE_KEY;

  const headers = { apikey: supabaseKey };

  const [authRes, restRes] = await Promise.all([
    fetch(`${supabaseUrl}/auth/v1/health`, { headers }),
    fetch(`${supabaseUrl}/rest/v1/`, { headers }),
  ]);

  console.log(
    `[keep-supabase-alive] run=${metadata.executionId} scheduledAt=${metadata.scheduledAt.toISOString()} auth=${authRes.status} rest=${restRes.status}`,
  );

  if (!authRes.ok) {
    throw new Error(`Supabase auth health check failed with HTTP ${authRes.status}`);
  }
});
