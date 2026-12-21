-- Corrección de codificación (solo datos, sin DDL).
--
-- Causa: el cliente `mysql` del contenedor corría con locale POSIX (latin1) al
-- ejecutar el seed de schema.sql, por lo que los bytes UTF-8 se guardaron
-- doblemente codificados ("Onboarding TÃ©cnico" = 54 C3 83 C2 A9 63 6E 69 63 6F).
--
-- Este script reinterpreta el texto almacenado como latin1 para recuperar los
-- bytes UTF-8 originales. Es idempotente: el WHERE solo actualiza filas que
-- difieren de su valor convertido, así que correrlo de nuevo no altera nada.
--
-- Uso (desde la raíz de implementacion/):
--   docker exec -i academia_ia_mysql mysql -uacademia_user -pacademia_password \
--     --default-character-set=utf8mb4 academia_ia < fix-encoding.sql

SET NAMES utf8mb4;

UPDATE courses
SET
  name = CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4),
  description = CONVERT(CAST(CONVERT(description USING latin1) AS BINARY) USING utf8mb4)
WHERE name <> CONVERT(CAST(CONVERT(name USING latin1) AS BINARY) USING utf8mb4)
   OR description <> CONVERT(CAST(CONVERT(description USING latin1) AS BINARY) USING utf8mb4);
