-- Correção pedida pelo Lucas em 28/12/2026: o God Of War 1 de PS2 que ele
-- cadastrou ficou sem capa/contracapa/fundo (a busca tinha achado o God of
-- War de 2018). Liga o registro existente na arte real embutida do clássico
-- de 2005 (capa e contracapa de PS2, cenário da Grécia antiga e tema
-- "The Vengeful Spartan"), sem alterar nenhum dado cadastrado por ele.
-- Os campos de arte buscada são limpos só nesse registro pra arte real
-- embutida valer na frente, no verso, no fundo do card e na música.
UPDATE games
SET cover_key = 'god-of-war-1',
    cover_blob_key = NULL,
    cover_back_blob_key = NULL,
    backdrop_blob_key = NULL,
    theme_url = NULL
WHERE lower(trim(title)) IN ('god of war 1', 'god of war i', 'god of war')
  AND (
    lower(coalesce(platform, '')) LIKE '%ps2%'
    OR lower(coalesce(platform, '')) LIKE '%playstation 2%'
  );
