import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { Pool } from 'pg';

if (existsSync('.env')) loadEnvFile('.env');
if (!process.env.DB_PASSWORD) {
  throw new Error(
    'Hãy cấu hình DB_PASSWORD trước khi tạo bảng bản dịch giao diện.',
  );
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE || 'du_lich_na',
});

const uiSeed = JSON.parse(
  readFileSync(
    new URL('../database/seeds/trang-giao-dien-ban-dich.json', import.meta.url),
    'utf8',
  ),
);
const databaseLabelSeed = JSON.parse(
  readFileSync(
    new URL('../database/seeds/trang-giao-dien-co-so-du-lieu-nhan.json', import.meta.url),
    'utf8',
  ),
);
const seed = [...uiSeed, ...databaseLabelSeed];
const pagesSeed = JSON.parse(
  readFileSync(
    new URL('../database/seeds/trang-giao-dien-trang.json', import.meta.url),
    'utf8',
  ),
);
const pageLinksSeed = [
  ...JSON.parse(
    readFileSync(
      new URL(
        '../database/seeds/trang-giao-dien-ban-dich-trang.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ),
  ...databaseLabelSeed.map(({ translation_key, page_key }) => ({
    translation_key,
    page_key,
  })),
];
const client = await pool.connect();

try {
  await client.query('BEGIN');
  const existing = await client.query(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'site_ui_translations'`,
  );
  const existingColumns = new Set(
    existing.rows.map(({ column_name }) => column_name),
  );
  if (
    existingColumns.size > 0 &&
    !['translation_key', 'vi', 'en', 'lo', 'updated_at'].every((column) =>
      existingColumns.has(column),
    )
  ) {
    throw new Error(
      'Bảng public.site_ui_translations đã tồn tại nhưng thiếu các cột bắt buộc.',
    );
  }

  await client.query(
    `CREATE TABLE IF NOT EXISTS public.site_ui_translations (
       translation_key text PRIMARY KEY,
       element_type text NOT NULL DEFAULT 'text'
         CONSTRAINT site_ui_translations_element_type_valid
         CHECK (element_type IN ('button', 'text')),
       vi text,
       en text,
       lo text,
       updated_at timestamptz NOT NULL DEFAULT now(),
       CONSTRAINT site_ui_translations_has_value
         CHECK (vi IS NOT NULL OR en IS NOT NULL OR lo IS NOT NULL)
     )`,
  );
  await client.query(
    `ALTER TABLE public.site_ui_translations
     ADD COLUMN IF NOT EXISTS element_type text NOT NULL DEFAULT 'text'`,
  );
  await client.query(
    `DO $$
     BEGIN
       IF NOT EXISTS (
         SELECT 1
         FROM pg_constraint
         WHERE conrelid = 'public.site_ui_translations'::regclass
           AND conname = 'site_ui_translations_element_type_valid'
       ) THEN
         ALTER TABLE public.site_ui_translations
           ADD CONSTRAINT site_ui_translations_element_type_valid
           CHECK (element_type IN ('button', 'text'));
       END IF;
     END;
     $$`,
  );
  await client.query(
    `CREATE TABLE IF NOT EXISTS public.site_ui_pages (
       page_key text PRIMARY KEY,
       vi text NOT NULL,
       en text NOT NULL,
       lo text NOT NULL,
       sort_order integer NOT NULL
     )`,
  );
  await client.query(
    `CREATE TABLE IF NOT EXISTS public.site_ui_translation_pages (
       translation_key text NOT NULL
         REFERENCES public.site_ui_translations(translation_key)
         ON DELETE CASCADE,
       page_key text NOT NULL
         REFERENCES public.site_ui_pages(page_key)
         ON DELETE CASCADE,
       PRIMARY KEY (translation_key, page_key)
     )`,
  );
  await client.query(
    `CREATE OR REPLACE FUNCTION public.set_site_ui_translations_updated_at()
     RETURNS trigger
     LANGUAGE plpgsql
     AS $$
     BEGIN
       NEW.updated_at = now();
       RETURN NEW;
     END;
     $$`,
  );
  await client.query(
    `DROP TRIGGER IF EXISTS site_ui_translations_set_updated_at
     ON public.site_ui_translations`,
  );
  await client.query(
    `CREATE TRIGGER site_ui_translations_set_updated_at
     BEFORE UPDATE ON public.site_ui_translations
     FOR EACH ROW
     EXECUTE FUNCTION public.set_site_ui_translations_updated_at()`,
  );

  let changed = 0;
  for (let offset = 0; offset < seed.length; offset += 100) {
    const batch = seed.slice(offset, offset + 100);
    const values = [];
    const placeholders = batch.map((row, rowIndex) => {
      const base = rowIndex * 5;
      values.push(
        row.translation_key,
        row.element_type,
        row.vi,
        row.en,
        row.lo,
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`;
    });
    const result = await client.query(
      `INSERT INTO public.site_ui_translations
         (translation_key, element_type, vi, en, lo)
       VALUES ${placeholders.join(', ')}
       ON CONFLICT (translation_key) DO UPDATE
       SET element_type = EXCLUDED.element_type,
           vi = CASE
             WHEN BTRIM(COALESCE(site_ui_translations.vi, '')) = ''
             THEN EXCLUDED.vi ELSE site_ui_translations.vi END,
           en = CASE
             WHEN BTRIM(COALESCE(site_ui_translations.en, '')) = ''
             THEN EXCLUDED.en ELSE site_ui_translations.en END,
           lo = CASE
             WHEN BTRIM(COALESCE(site_ui_translations.lo, '')) = ''
             THEN EXCLUDED.lo ELSE site_ui_translations.lo END
       WHERE site_ui_translations.element_type
              IS DISTINCT FROM EXCLUDED.element_type
          OR (BTRIM(COALESCE(site_ui_translations.vi, '')) = '' AND EXCLUDED.vi IS NOT NULL)
          OR (BTRIM(COALESCE(site_ui_translations.en, '')) = '' AND EXCLUDED.en IS NOT NULL)
          OR (BTRIM(COALESCE(site_ui_translations.lo, '')) = '' AND EXCLUDED.lo IS NOT NULL)`,
      values,
    );
    changed += result.rowCount ?? 0;
  }

  let pageCountChanged = 0;
  for (let offset = 0; offset < pagesSeed.length; offset += 100) {
    const batch = pagesSeed.slice(offset, offset + 100);
    const values = [];
    const placeholders = batch.map((page, rowIndex) => {
      const base = rowIndex * 5;
      values.push(page.page_key, page.vi, page.en, page.lo, page.sort_order);
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`;
    });
    const result = await client.query(
      `INSERT INTO public.site_ui_pages
         (page_key, vi, en, lo, sort_order)
       VALUES ${placeholders.join(', ')}
       ON CONFLICT (page_key) DO UPDATE
       SET vi = EXCLUDED.vi,
           en = EXCLUDED.en,
           lo = EXCLUDED.lo,
           sort_order = EXCLUDED.sort_order
       WHERE site_ui_pages.vi IS DISTINCT FROM EXCLUDED.vi
          OR site_ui_pages.en IS DISTINCT FROM EXCLUDED.en
          OR site_ui_pages.lo IS DISTINCT FROM EXCLUDED.lo
          OR site_ui_pages.sort_order IS DISTINCT FROM EXCLUDED.sort_order`,
      values,
    );
    pageCountChanged += result.rowCount ?? 0;
  }

  let pageLinksInserted = 0;
  for (let offset = 0; offset < pageLinksSeed.length; offset += 100) {
    const batch = pageLinksSeed.slice(offset, offset + 100);
    const values = [];
    const placeholders = batch.map((link, rowIndex) => {
      const base = rowIndex * 2;
      values.push(link.translation_key, link.page_key);
      return `($${base + 1}, $${base + 2})`;
    });
    const result = await client.query(
      `INSERT INTO public.site_ui_translation_pages
         (translation_key, page_key)
       VALUES ${placeholders.join(', ')}
       ON CONFLICT (translation_key, page_key) DO NOTHING`,
      values,
    );
    pageLinksInserted += result.rowCount ?? 0;
  }

  const total = await client.query(
    'SELECT COUNT(*)::text AS count FROM public.site_ui_translations',
  );
  const pageLinkTotal = await client.query(
    'SELECT COUNT(*)::text AS count FROM public.site_ui_translation_pages',
  );
  await client.query('COMMIT');
  console.log(
    `Danh mục bản dịch sẵn sàng: ${total.rows[0]?.count ?? '0'} mục; cập nhật ${changed} bản dịch, ${pageCountChanged} trang; thêm ${pageLinksInserted} liên kết trang (tổng ${pageLinkTotal.rows[0]?.count ?? '0'}).`,
  );
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
