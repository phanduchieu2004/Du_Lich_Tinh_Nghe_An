import { BadRequestException } from '@nestjs/common';
import {
  parseSiteUiLanguage,
  SiteUiTranslationsService,
} from './trang-giao-dien-ban-dich-dich-vu.js';

describe('SiteUiTranslationsService', () => {
  it('loads the selected language column with Vietnamese fallback', async () => {
    const service = new SiteUiTranslationsService();
    const query = vi.fn().mockResolvedValue({
      rows: [
        {
          key: 'key:destination.submit',
          value: 'Sign in',
          elementType: 'button',
        },
      ],
    });
    Reflect.set(service, 'pool', { query });

    await expect(service.getTranslations('en')).resolves.toEqual({
      language: 'en',
      translations: [
        {
          key: 'key:destination.submit',
          value: 'Sign in',
          elementType: 'button',
        },
      ],
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('COALESCE(en, vi)'),
    );
  });

  it('loads database column labels from the selected language column', async () => {
    const service = new SiteUiTranslationsService();
    const query = vi.fn().mockResolvedValue({
      rows: [{ columnName: 'ma_thuc_the', label: 'Entity code' }],
    });
    Reflect.set(service, 'pool', { query });

    await expect(service.getDatabaseColumnLabels('en')).resolves.toEqual({
      language: 'en',
      labels: { ma_thuc_the: 'Entity code' },
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("COALESCE(en, vi) AS label"),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("translation_key LIKE 'key:admin.database.column.%'"),
    );
  });

  it('lists translation keys with both text and button types for administration', async () => {
    const service = new SiteUiTranslationsService();
    const rows = [
      {
        key: 'key:map.optimize',
        elementType: 'button',
        pages: ['map'],
        vi: 'Tối ưu thứ tự',
        en: 'Optimize order',
        lo: 'ຈັດລຳດັບໃຫ້ເໝາະສົມ',
        updatedAt: '2026-12-11T00:00:00.000Z',
      },
    ];
    const query = vi.fn().mockResolvedValue({ rows });
    Reflect.set(service, 'pool', { query });

    await expect(service.getAdminTranslations()).resolves.toEqual(rows);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('element_type AS "elementType"'),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('site_ui_translation_pages'),
    );
  });

  it('lists page labels in the selected language and hides empty pages', async () => {
    const service = new SiteUiTranslationsService();
    const rows = [
      { key: 'all', label: 'All pages' },
      { key: 'home', label: 'Home page' },
    ];
    const query = vi.fn().mockResolvedValue({ rows });
    Reflect.set(service, 'pool', { query });

    await expect(service.getAdminPages('en')).resolves.toEqual(rows);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('COALESCE(en, vi)'),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('site_ui_translation_pages'),
    );
  });

  it('updates only translation text and returns the saved row', async () => {
    const service = new SiteUiTranslationsService();
    const row = {
      key: 'key:map.optimize',
      elementType: 'button',
      vi: 'Tối ưu thứ tự',
      en: 'Optimize route',
      lo: 'ຈັດລຳດັບເສັ້ນທາງ',
      updatedAt: '2026-12-11T00:00:00.000Z',
    };
    const query = vi.fn().mockResolvedValue({ rows: [row] });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.updateAdminTranslation('key:map.optimize', {
        vi: row.vi,
        en: row.en,
        lo: row.lo,
      }),
    ).resolves.toEqual(row);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE public.site_ui_translations'),
      ['key:map.optimize', row.vi, row.en, row.lo],
    );
  });

  it('validates Vietnamese, English, and Lao language codes', () => {
    expect(parseSiteUiLanguage(undefined)).toBe('vi');
    expect(parseSiteUiLanguage('en')).toBe('en');
    expect(parseSiteUiLanguage('lo')).toBe('lo');
    expect(() => parseSiteUiLanguage('fr')).toThrow(BadRequestException);
  });
});
