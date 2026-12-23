# Site UI translations

The shared interface language catalog is stored in
`public.site_ui_translations`. Run `npm run db:migrate:ui-translations` after
configuring the PostgreSQL settings in `.env`. The migration creates the table
and seeds the English and Lao UI translations currently used by the site.
Existing translation values are not overwritten on later runs, so edits are
preserved; `element_type` is synchronized with the seed metadata.

| Column            | Purpose                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `translation_key` | Unique key. `key:` rows identify explicitly tagged UI elements; `text:` rows identify exact UI text; `pattern:` rows identify named dynamic labels; `pattern-source:` rows identify source strings containing dynamic values. |
| `element_type`    | UI element category: `button` or `text`. This classifies existing markup; it does not create or replace elements.                                |
| `vi`              | Vietnamese text                                                                                                                                  |
| `en`              | English text                                                                                                                                     |
| `lo`              | Lao text                                                                                                                                         |
| `updated_at`      | Last database-managed update timestamp                                                                                                           |

The site reads the selected language from `GET /api/site-ui-translations?lang=vi`,
`en`, or `lo`. A missing translation falls back to Vietnamese. The public API
is read-only and returns each entry's `key`, translated `value`, and
`elementType`. Administrators can edit translation rows in the database browser
or directly in PostgreSQL. The client updates labels without replacing existing
button elements or their event handlers.

Administrators can also manage all three language values, search by key or
translation, and filter by button/text type and page at `/admin/languages`.
Page names are stored in `public.site_ui_pages`; the many-to-many
`public.site_ui_translation_pages` table maps translation keys to every page
where they appear. Database table and column labels are included in the same
catalog; after schema changes, refresh their seed with
`node scripts/tao-trang-giao-dien-co-so-du-lieu-nhan.mjs`, then run
`npm run db:migrate:ui-translations`. Existing administrator edits are
preserved by the migration. These tables and their seeds are created by the
same idempotent migration. The page and its APIs require an administrator session;
`GET /api/admin/site-ui-translations/pages?lang=vi|en|lo` returns localized
filter labels. Its headings, filters, table labels, buttons, status messages,
and pagination pattern are also stored in the same three-language catalog.

Run `npm run ui:sync-translations` to add source strings and dynamic text
patterns found in EJS views, frontend JavaScript, server TypeScript, PWA files,
and static VR360 pages to the seed catalog. The scan also links entries to the
page filters. Review the seed changes, then run
`npm run db:migrate:ui-translations` to persist them. This scanner registers
source text; it does not machine-translate it. English or Lao values that are
still empty must be completed in language management and otherwise fall back
to Vietnamese at runtime.
