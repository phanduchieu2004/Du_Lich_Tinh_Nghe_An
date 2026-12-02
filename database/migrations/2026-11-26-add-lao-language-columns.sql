-- Adds nullable Lao counterparts for English columns in public application tables.
-- Existing values are left unchanged; Lao translations can be entered separately.
BEGIN;

DO $migration$
DECLARE
  source_column RECORD;
  target_column TEXT;
  added_count INTEGER := 0;
BEGIN
  FOR source_column IN
    SELECT
      c.table_schema,
      c.table_name,
      c.column_name,
      CASE
        WHEN c.column_name ~* 'tieng_anh$'
          THEN regexp_replace(c.column_name, 'tieng_anh$', 'tieng_lao', 'i')
        WHEN c.column_name ~* '_en$'
          THEN regexp_replace(c.column_name, '_en$', '_lo', 'i')
        WHEN c.column_name ~* '_english$'
          THEN regexp_replace(c.column_name, '_english$', '_lo', 'i')
        WHEN c.column_name ~* 'english'
          THEN regexp_replace(c.column_name, 'english', 'lao', 'i')
        WHEN c.column_name ~ '[A-Za-z]En$'
          THEN regexp_replace(c.column_name, 'En$', 'Lo')
      END AS lao_column_name,
      format_type(a.atttypid, a.atttypmod) AS formatted_type
    FROM information_schema.columns AS c
    JOIN information_schema.tables AS t
      ON t.table_schema = c.table_schema
      AND t.table_name = c.table_name
      AND t.table_type = 'BASE TABLE'
    JOIN pg_class AS r
      ON r.relname = c.table_name
    JOIN pg_namespace AS n
      ON n.oid = r.relnamespace
      AND n.nspname = c.table_schema
    JOIN pg_attribute AS a
      ON a.attrelid = r.oid
      AND a.attname = c.column_name
      AND a.attnum > 0
      AND NOT a.attisdropped
    WHERE c.table_schema = 'public'
      AND c.table_name NOT IN (
        'admin_accounts',
        'admin_sessions',
        'users',
        'spatial_ref_sys'
      )
      AND (
        c.column_name ~* '(_en|_english|tieng_anh)$'
        OR c.column_name ~* 'english'
        OR c.column_name ~ '[A-Za-z]En$'
      )
    ORDER BY c.table_name, c.ordinal_position
  LOOP
    target_column := source_column.lao_column_name;

    IF target_column IS NOT NULL AND NOT EXISTS (
      SELECT 1
      FROM information_schema.columns AS existing
      WHERE existing.table_schema = source_column.table_schema
        AND existing.table_name = source_column.table_name
        AND existing.column_name = target_column
    ) THEN
      EXECUTE format(
        'ALTER TABLE %I.%I ADD COLUMN %I %s',
        source_column.table_schema,
        source_column.table_name,
        target_column,
        source_column.formatted_type
      );
      added_count := added_count + 1;
    END IF;
  END LOOP;

  RAISE NOTICE 'Added % Lao translation columns.', added_count;
END
$migration$;

COMMIT;
