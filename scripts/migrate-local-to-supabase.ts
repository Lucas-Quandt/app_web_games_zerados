// Script de migração única: lê os jogos salvos no SQLite local (data/app.db)
// e as imagens em disco (data/blobs/) e envia tudo para a sua conta no
// Supabase (tabela public.games + bucket privado game-art), respeitando RLS.
//
// Como usar depois de criar sua conta no app:
//   bun run migrate:local
//
// Nenhum jogo fica salvo no código do app — este script só lê data/app.db
// localmente uma vez pra popular a nuvem.

import { Database } from "bun:sqlite";
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const root = join(import.meta.dir, "..");
const dbPath = join(root, "data", "app.db");
const blobsDir = join(root, "data", "blobs");
const blobsIndexPath = join(blobsDir, "index.json");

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
  process.env.VITE_SUPABASE_URL ?? fileEnv.VITE_SUPABASE_URL ?? "";
const supabaseKey =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  fileEnv.VITE_SUPABASE_PUBLISHABLE_KEY ??
  "";

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "Erro: configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY em .env.local.",
  );
  process.exit(1);
}

if (!existsSync(dbPath)) {
  console.error(`Banco local não encontrado em ${dbPath}.`);
  process.exit(1);
}

interface LocalGameRow {
  id: number;
  section: string;
  title: string;
  finished_on: string | null;
  hours_seconds: number | null;
  platform: string | null;
  rating: number | null;
  genre: string | null;
  developer: string | null;
  release_on: string | null;
  replay_number: number | null;
  platinum_total: number | null;
  cover_key: string | null;
  cover_blob_key: string | null;
  cover_back_blob_key: string | null;
  backdrop_blob_key: string | null;
  box_format: string | null;
  theme_url: string | null;
  mascot_spec: string | null;
}

interface BlobEntry {
  contentType: string;
  objectId: string;
  sizeBytes: number;
}

const blobIndex: Record<string, BlobEntry> = existsSync(blobsIndexPath)
  ? (JSON.parse(readFileSync(blobsIndexPath, "utf8")) as Record<
      string,
      BlobEntry
    >)
  : {};

const rl = createInterface({ input, output });
const email = (
  process.env.MIGRATE_EMAIL ??
  (await rl.question("E-mail da tua conta no app (Supabase Auth): "))
).trim();
const password =
  process.env.MIGRATE_PASSWORD ?? (await rl.question("Senha da conta: "));
rl.close();

if (!email || !password) {
  console.error("E-mail e senha são obrigatórios pra autenticar no Supabase.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: authData, error: authErr } =
  await supabase.auth.signInWithPassword({ email, password });

if (authErr || !authData.user) {
  console.error(
    "Não consegui entrar na tua conta:",
    authErr?.message ?? "credenciais inválidas",
  );
  console.error(
    "Dica: primeiro abra o app, crie sua conta na aba 'Criar conta' (e confirme o e-mail se o Supabase pedir) e depois rode este comando.",
  );
  process.exit(1);
}

const userId = authData.user.id;
console.log(`Conectado como ${authData.user.email} (${userId}).`);

const sqlite = new Database(dbPath, { readonly: true });
const localGames = sqlite
  .query("SELECT * FROM games ORDER BY id ASC")
  .all() as LocalGameRow[];
sqlite.close();

console.log(`Encontrados ${localGames.length} jogos no banco local.`);

const { data: existingRows, error: listErr } = await supabase
  .from("games")
  .select("section, title, finished_on");

if (listErr) {
  console.error("Erro ao consultar jogos já existentes no Supabase:", listErr.message);
  process.exit(1);
}

const existingKeys = new Set(
  (existingRows ?? []).map(
    (r) =>
      `${r.section}|${String(r.title).trim().toLowerCase()}|${r.finished_on ?? ""}`,
  ),
);

const uploadedBlobs = new Map<string, string>();

async function uploadLocalBlob(localKey: string | null): Promise<string | null> {
  if (!localKey) return null;
  if (uploadedBlobs.has(localKey)) return uploadedBlobs.get(localKey) ?? null;
  const entry = blobIndex[localKey];
  if (!entry) return null;
  const objectFile = join(
    blobsDir,
    "objects",
    entry.objectId.slice(0, 2),
    entry.objectId,
  );
  if (!existsSync(objectFile)) return null;
  const bytes = readFileSync(objectFile);
  const safeName = localKey.replace(/^covers\//, "").replace(/[^a-zA-Z0-9._-]/g, "_");
  const remotePath = `${userId}/migrated-${safeName}`;
  const { error: uploadErr } = await supabase.storage
    .from("game-art")
    .upload(remotePath, bytes, {
      contentType: entry.contentType || "image/jpeg",
      upsert: true,
    });
  if (uploadErr) {
    console.warn(`Aviso: não consegui subir o blob ${localKey}: ${uploadErr.message}`);
    return null;
  }
  uploadedBlobs.set(localKey, remotePath);
  console.log(`  Imagem enviada pro Storage: ${remotePath}`);
  return remotePath;
}

let insertedCount = 0;
let skippedCount = 0;

for (const g of localGames) {
  const dedupeKey = `${g.section}|${g.title.trim().toLowerCase()}|${g.finished_on ?? ""}`;
  if (existingKeys.has(dedupeKey)) {
    console.log(`- Pulando (já existe na nuvem): ${g.title} [${g.section}]`);
    skippedCount++;
    continue;
  }

  const coverBlobKey = await uploadLocalBlob(g.cover_blob_key);
  const coverBackBlobKey = await uploadLocalBlob(g.cover_back_blob_key);
  const backdropBlobKey = await uploadLocalBlob(g.backdrop_blob_key);

  let parsedMascot: unknown = null;
  if (g.mascot_spec) {
    try {
      parsedMascot = JSON.parse(g.mascot_spec);
    } catch {
      parsedMascot = null;
    }
  }

  const { error: insErr } = await supabase.from("games").insert({
    user_id: userId,
    section: g.section,
    title: g.title,
    finished_on: g.finished_on,
    hours_seconds: g.hours_seconds,
    platform: g.platform,
    rating: g.rating,
    genre: g.genre,
    developer: g.developer,
    release_on: g.release_on,
    replay_number: g.replay_number,
    platinum_total: g.platinum_total,
    cover_key: g.cover_key,
    cover_blob_key: coverBlobKey,
    cover_back_blob_key: coverBackBlobKey,
    backdrop_blob_key: backdropBlobKey,
    box_format: g.box_format,
    theme_url: g.theme_url,
    mascot_spec: parsedMascot,
  });

  if (insErr) {
    console.error(`Erro ao importar "${g.title}": ${insErr.message}`);
  } else {
    console.log(`+ Importado: ${g.title} [${g.section}]`);
    insertedCount++;
    existingKeys.add(dedupeKey);
  }
}

console.log(
  `\nConcluído! ${insertedCount} importados, ${skippedCount} já existiam, ${uploadedBlobs.size} imagens enviadas ao Supabase Storage.`,
);
