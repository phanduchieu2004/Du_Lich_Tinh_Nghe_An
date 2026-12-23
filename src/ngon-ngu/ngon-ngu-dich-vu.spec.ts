import { BadRequestException } from '@nestjs/common';
import {
  BilingualContentService,
  parseSiteLanguage,
} from './ngon-ngu-dich-vu.js';

describe('BilingualContentService', () => {
  it('uses sibling English columns and leaves untranslated content empty', async () => {
    const service = new BilingualContentService();

    await expect(
      service.localizeRecords(
        'destinations',
        [
          {
            id: 12,
            name: 'Tên tiếng Việt',
            name_en: 'English name',
            summary: 'Mô tả tiếng Việt',
            rawData: { note: 'Ghi chú tiếng Việt' },
            rawData_en: { note: 'English note' },
            image_url: '/images/place.jpg',
          },
        ],
        'en',
        ['name', 'summary'],
      ),
    ).resolves.toEqual([
      {
        id: 12,
        name: 'English name',
        summary: null,
        rawData: { note: 'English note' },
        image_url: '/images/place.jpg',
        translationLanguage: 'en',
        untranslatedFields: ['summary'],
      },
    ]);
  });

  it('keeps Vietnamese values and does not expose English-only columns', async () => {
    const service = new BilingualContentService();

    await expect(
      service.localizeRecords(
        'destinations',
        [{ name: 'Tên tiếng Việt', name_en: 'English name' }],
        'vi',
        ['name'],
      ),
    ).resolves.toEqual([{ name: 'Tên tiếng Việt' }]);
  });

  it('localizes JSON arrays by matching each item with its English value', async () => {
    const service = new BilingualContentService();

    await expect(
      service.localizeRecords(
        'destinations',
        [
          {
            sections: [{ title: 'Tiêu đề', title_en: 'English title' }],
            sections_en: [{ title: 'English title' }],
          },
        ],
        'en',
        [],
      ),
    ).resolves.toEqual([
      {
        sections: [{ title: 'English title' }],
        translationLanguage: 'en',
        untranslatedFields: [],
      },
    ]);
  });

  it('uses Lao sibling columns without exposing language-specific fields', async () => {
    const service = new BilingualContentService();

    await expect(
      service.localizeRecords(
        'destinations',
        [
          {
            name: 'Tên tiếng Việt',
            name_en: 'English name',
            name_lo: 'ຊື່ພາສາລາວ',
            summary: 'Mô tả tiếng Việt',
            summary_en: 'English summary',
            rawData: { note: 'Ghi chú tiếng Việt' },
            rawData_lo: { note: 'ໝາຍເຫດພາສາລາວ' },
          },
        ],
        'lo',
        ['name', 'summary'],
      ),
    ).resolves.toEqual([
      {
        name: 'ຊື່ພາສາລາວ',
        summary: null,
        rawData: { note: 'ໝາຍເຫດພາສາລາວ' },
        translationLanguage: 'lo',
        untranslatedFields: ['summary'],
      },
    ]);
  });

  it('supports legacy _tieng_lao columns without returning them as separate fields', async () => {
    const service = new BilingualContentService();

    await expect(
      service.localizeRecords(
        'destinations',
        [
          {
            description: 'Mô tả tiếng Việt',
            description_tieng_lao: 'ຄຳອະທິບາຍ',
          },
        ],
        'lo',
        ['description'],
      ),
    ).resolves.toEqual([
      {
        description: 'ຄຳອະທິບາຍ',
        translationLanguage: 'lo',
        untranslatedFields: [],
      },
    ]);
  });

  it('accepts Vietnamese, English, and Lao language codes', () => {
    expect(parseSiteLanguage(undefined)).toBe('vi');
    expect(parseSiteLanguage('en')).toBe('en');
    expect(parseSiteLanguage('lo')).toBe('lo');
    expect(() => parseSiteLanguage('fr')).toThrow(BadRequestException);
  });
});
