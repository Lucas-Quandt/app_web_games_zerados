// Servidor estático local pra testar o app buildado em dist/.
// Todos os dados, autenticação, imagens e busca de artes agora rodam
// diretamente na nuvem (Supabase), sem banco SQLite nem blobs locais.
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const distDir = join(root, "dist");
const port = Number(process.env.PORT ?? 5173);

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const file = Bun.file(join(distDir, rel));
    if (await file.exists()) return new Response(file);
    return new Response(Bun.file(join(distDir, "index.html")));
  },
});

console.log(`Meus Jogos Zerados (Supabase) rodando em http://localhost:${port}`);
console.log("Ctrl+C pra parar.");
