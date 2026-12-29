-- Lucas tentou registrar 23:08:14 (83294 segundos) no 007 First Light em
-- 27/12/2026, mas o campo de horas rejeitou o formato 230814 e nada salvou.
-- Registra o valor que ele já tinha tentado salvar, sem tocar nos outros dados.
UPDATE games SET hours_seconds = 83294 WHERE cover_key = '007';
