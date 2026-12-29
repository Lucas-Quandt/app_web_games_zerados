-- Lucas adicionou o Planet Zoo de novo em Infinitos e o registro novo ficou
-- com a contracapa criada pelo app, enquanto o de Zerados tem a contracapa
-- fisica real embutida. Liga a arte real conhecida (cover_key) em qualquer
-- registro dos 7 jogos originais que ainda nao tenha, em qualquer secao,
-- sem mexer nos dados cadastrados (frente buscada continua valendo por cima;
-- a chave traz contracapa real, musica tema e arte do card).
UPDATE games SET cover_key = 'planet-zoo' WHERE cover_key IS NULL AND lower(trim(title)) IN ('planet zoo', 'planet zoo console edition');
--> statement-breakpoint
UPDATE games SET cover_key = 'ff1' WHERE cover_key IS NULL AND lower(trim(title)) IN ('final fantasy 1', 'final fantasy i', 'final fantasy');
--> statement-breakpoint
UPDATE games SET cover_key = 're1' WHERE cover_key IS NULL AND lower(trim(title)) IN ('resident evil 1', 'resident evil i', 'resident evil');
--> statement-breakpoint
UPDATE games SET cover_key = 'ac-origins' WHERE cover_key IS NULL AND lower(trim(title)) IN ('assassin''s creed origins');
--> statement-breakpoint
UPDATE games SET cover_key = 'tales' WHERE cover_key IS NULL AND lower(trim(title)) IN ('tales of symphonia', 'tales of symphonia chronicles');
--> statement-breakpoint
UPDATE games SET cover_key = 'fallout3' WHERE cover_key IS NULL AND lower(trim(title)) IN ('fallout 3', 'fallout 3 game of the year edition', 'fallout 3 goty');
--> statement-breakpoint
UPDATE games SET cover_key = '007' WHERE cover_key IS NULL AND lower(trim(title)) IN ('007 first light');
