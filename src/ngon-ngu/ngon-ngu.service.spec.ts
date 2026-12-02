import { BadRequestException } from '@nestjs/common';
import {
  BilingualContentService,
  parseSiteLanguage,
} from './ngon-ngu.service.js';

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

  it('accepts only Vietnamese and English language codes', () => {
    expect(parseSiteLanguage(undefined)).toBe('vi');
    expect(parseSiteLanguage('en')).toBe('en');
    expect(() => parseSiteLanguage('fr')).toThrow(BadRequestException);
  });
});
