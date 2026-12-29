// Build do cliente com Bun: empacota client/src/main.tsx + Tailwind pra dist/,
// injeta as variáveis públicas do Supabase (.env.local / process.env) e gera
// o dist/index.html pronto pra rodar local ou subir em hospedagem estática
// (Vercel, Cloudflare Pages, Netlify).
import tailwind from "bun-plugin-tailwind";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");

function loadEnvFile(filename: string): Record<string, string> {
  const path = join(root, filename);
  if (!existsSync(path)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const fileEnv = {
  ...loadEnvFile(".env"),
  ...loadEnvFile(".env.local"),
};

const supabaseUrl =
  process.env.VITE_SUPABASE_URL ??
  process.env.PUBLIC_SUPABASE_URL ??
  fileEnv.VITE_SUPABASE_URL ??
  fileEnv.PUBLIC_SUPABASE_URL ??
  "";

const supabasePublishableKey =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  fileEnv.VITE_SUPABASE_PUBLISHABLE_KEY ??
  fileEnv.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "";

if (!supabaseUrl || !supabasePublishableKey) {
  console.warn(
    "Aviso: VITE_SUPABASE_URL ou VITE_SUPABASE_PUBLISHABLE_KEY não definidos no build.",
  );
}

const result = await Bun.build({
  entrypoints: [join(root, "client/src/main.tsx")],
  outdir: join(root, "dist"),
  naming: "[name].[ext]",
  target: "browser",
  plugins: [tailwind],
  define: {
    "process.env.NODE_ENV": '"production"',
    __SUPABASE_URL__: JSON.stringify(supabaseUrl),
    __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(supabasePublishableKey),
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
      supabasePublishableKey,
    ),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

const html = readFileSync(join(root, "client/index.html"), "utf8").replace(
  '<script src="./src/main.tsx" type="module"></script>',
  '<link rel="stylesheet" href="./main.css" />\n    <script src="./main.js" type="module"></script>',
);
writeFileSync(join(root, "dist/index.html"), html);
console.log("Cliente buildado em dist/.");
