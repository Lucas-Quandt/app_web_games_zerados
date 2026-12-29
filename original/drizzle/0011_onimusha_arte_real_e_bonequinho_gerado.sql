ALTER TABLE games ADD COLUMN mascot_spec TEXT;
--> statement-breakpoint
-- Correção pedida pelo Lucas em 28/12/2026: o Onimusha de PS2 que ele
-- cadastrou ficou com a contracapa criada pelo app e bonequinho nada a
-- ver. Liga o registro existente na arte real embutida do Onimusha:
-- Warlords de PS2 (contracapa física americana e cenário do Samanosuke;
-- a capa e a cena que a busca já achou pra ele ficam como estão), sem
-- alterar nenhum dado cadastrado por ele. O bonequinho vira o
-- Samanosuke pela mesma chave.
UPDATE games
SET cover_key = 'onimusha'
WHERE lower(trim(title)) IN ('onimusha', 'onimusha warlords', 'onimusha: warlords')
  AND cover_key IS NULL
  AND (
    platform IS NULL
    OR lower(platform) LIKE '%ps2%'
    OR lower(platform) LIKE '%playstation 2%'
  );
