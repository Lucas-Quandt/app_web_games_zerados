// Coleção de jogos do Lucas: zerados, rezerados, platinados e infinitos.
// Datas são dias civis em ISO (yyyy-mm-dd); horas são duração em segundos.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const games = sqliteTable("games", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  section: text("section", {
    enum: ["zerados", "rezerados", "platinados", "infinitos"],
  }).notNull(),
  title: text("title").notNull(),
  finishedOn: text("finished_on"),
  hoursSeconds: integer("hours_seconds"),
  platform: text("platform"),
  rating: integer("rating"),
  genre: text("genre"),
  developer: text("developer"),
  releaseOn: text("release_on"),
  replayNumber: integer("replay_number"),
  platinumTotal: integer("platinum_total"),
  // Chave de uma capa que já vem no app (assets) ou blob de capa enviada por URL.
  coverKey: text("cover_key"),
  coverBlobKey: text("cover_blob_key"),
  // Blob da contracapa real enviada por URL (verso da caixinha 3D).
  coverBackBlobKey: text("cover_back_blob_key"),
  // Blob da arte temática de fundo do card 3D (cenário do jogo, imagem
  // diferente da capa e da contracapa). Nulo = arte embutida dos 7
  // originais (por cover_key) ou cenário de cores do gênero.
  backdropBlobKey: text("backdrop_blob_key"),
  // Formato da caixinha escolhido manualmente (ex.: "megadrive").
  // Nulo = automático, detectado pelo campo plataforma.
  boxFormat: text("box_format"),
  // Link da música tema escolhido pelo Lucas (áudio direto ou YouTube).
  // Nulo = usa o tema embutido do jogo, quando houver.
  themeUrl: text("theme_url"),
  // Bonequinho 3D sob medida gerado pela IA do app a partir do jogo
  // identificado (título + plataforma + ano): JSON com personagem,
  // cores, chapéu/cabelo, roupa, item e animação. Guardado no registro
  // pra não regenerar a cada abertura do card. Nulo = biblioteca de
  // personagens conhecidos ou genérico por tema/gênero.
  mascotSpec: text("mascot_spec"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
