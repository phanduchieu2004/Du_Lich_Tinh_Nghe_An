import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Pool } from 'pg';

export type SiteUiLanguage = 'vi' | 'en' | 'lo';
export type SiteUiElementType = 'button' | 'text';

export interface AdminSiteUiTranslation {
  key: string;
  elementType: SiteUiElementType;
  pages: string[];
  vi: string | null;
  en: string | null;
  lo: string | null;
  updatedAt: string;
}

export interface AdminSiteUiPage {
  key: string;
  label: string;
}

export function parseSiteUiLanguage(value: string | undefined): SiteUiLanguage {
  if (value === undefined || value === 'vi') return 'vi';
  if (value === 'en' || value === 'lo') return value;
  throw new BadRequestException('Ngôn ngữ chỉ hỗ trợ vi, en hoặc lo.');
}

@Injectable()
export class SiteUiTranslationsService implements OnModuleDestroy {
  private pool: Pool | undefined;

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async getTranslations(language: SiteUiLanguage): Promise<{
    language: SiteUiLanguage;
    translations: Array<{
      key: string;
      value: string;
      elementType: SiteUiElementType;
    }>;
  }> {
    const column = { vi: 'vi', en: 'en', lo: 'lo' }[language];
    const result = await this.getPool().query<{
      key: string;
      value: string;
      elementType: SiteUiElementType;
    }>(
      `SELECT translation_key AS "key",
              element_type AS "elementType",
              COALESCE(${column}, vi) AS "value"
       FROM public.site_ui_translations
       WHERE COALESCE(${column}, vi) IS NOT NULL
         AND BTRIM(COALESCE(${column}, vi)) <> ''
       ORDER BY translation_key`,
    );
    return { language, translations: result.rows };
  }

  async getDatabaseColumnLabels(language: SiteUiLanguage): Promise<{
    language: SiteUiLanguage;
    labels: Record<string, string>;
  }> {
    const column = { vi: 'vi', en: 'en', lo: 'lo' }[language];
    const result = await this.getPool().query<{
      columnName: string;
      label: string;
    }>(
      `SELECT SUBSTRING(
                translation_key
                FROM LENGTH('key:admin.database.column.') + 1
              ) AS "columnName",
              COALESCE(${column}, vi) AS label
       FROM public.site_ui_translations
       WHERE translation_key LIKE 'key:admin.database.column.%'
         AND BTRIM(COALESCE(${column}, vi)) <> ''
       ORDER BY translation_key`,
    );
    return {
      language,
      labels: Object.fromEntries(
        result.rows.map(({ columnName, label }) => [columnName, label]),
      ),
    };
  }

  async getAdminTranslations(): Promise<AdminSiteUiTranslation[]> {
    const result = await this.getPool().query<AdminSiteUiTranslation>(
      `SELECT translation_key AS "key",
              element_type AS "elementType",
              ARRAY(
                SELECT page_key
                FROM public.site_ui_translation_pages
                WHERE translation_key = site_ui_translations.translation_key
                ORDER BY page_key
              ) AS pages,
              vi,
              en,
              lo,
              updated_at AS "updatedAt"
       FROM public.site_ui_translations
       ORDER BY element_type, translation_key`,
    );
    return result.rows;
  }

  async getAdminPages(language: SiteUiLanguage): Promise<AdminSiteUiPage[]> {
    const column = { vi: 'vi', en: 'en', lo: 'lo' }[language];
    const result = await this.getPool().query<AdminSiteUiPage>(
      `SELECT page_key AS "key",
              COALESCE(${column}, vi) AS "label"
       FROM public.site_ui_pages
       WHERE page_key = 'all'
          OR EXISTS (
            SELECT 1
            FROM public.site_ui_translation_pages
            WHERE site_ui_translation_pages.page_key = site_ui_pages.page_key
          )
       ORDER BY sort_order, page_key`,
    );
    return result.rows;
  }

  async updateAdminTranslation(
    key: string,
    translations: Record<SiteUiLanguage, string>,
  ): Promise<AdminSiteUiTranslation> {
    const result = await this.getPool().query<AdminSiteUiTranslation>(
      `UPDATE public.site_ui_translations
       SET vi = $2, en = $3, lo = $4
       WHERE translation_key = $1
       RETURNING translation_key AS "key",
                 element_type AS "elementType",
                 vi,
                 en,
                 lo,
                 updated_at AS "updatedAt"`,
      [key, translations.vi, translations.en, translations.lo],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Không tìm thấy mục bản dịch.');
    }
    return row;
  }

  private getPool(): Pool {
    if (!this.pool) {
      if (!process.env.DB_PASSWORD) {
        throw new ServiceUnavailableException(
          'Chưa cấu hình DB_PASSWORD cho PostgreSQL.',
        );
      }
      this.pool = new Pool({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD,
        database: process.env.DB_DATABASE || 'du_lich_na',
      });
    }
    return this.pool;
  }
}
