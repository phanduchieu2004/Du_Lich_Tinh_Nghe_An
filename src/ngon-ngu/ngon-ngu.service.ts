import { BadRequestException, Injectable } from '@nestjs/common';

export type SiteLanguage = 'vi' | 'en';

const NON_CONTENT_FIELDS = new Set([
  'id',
  'code',
  'slug',
  'lat',
  'long',
  'latitude',
  'longitude',
  'image',
  'imageUrl',
  'image_url',
  'image_big',
  'file_name',
  'thumbnail',
  'url',
  'url_booking',
  'publicUrl',
  'public_url',
  'path',
  'source',
  'tuNgay',
  'denNgay',
  'start_time',
  'end_time',
  'publish_at',
  'created_at',
  'updated_at',
  'namBaoCao',
  'startDate',
  'endDate',
  'createdAt',
  'updatedAt',
  'publishedAt',
]);

export function parseSiteLanguage(value: string | undefined): SiteLanguage {
  if (value === undefined || value === 'vi') return 'vi';
  if (value === 'en') return 'en';
  throw new BadRequestException('Ngôn ngữ chỉ hỗ trợ vi hoặc en.');
}

@Injectable()
export class BilingualContentService {
  async localizeRecords<T extends object>(
    _source: string,
    records: T[],
    language: SiteLanguage,
    fields: string[],
  ): Promise<T[]> {
    return records.map((record) => {
      const missing: string[] = [];
      const localized = this.localizeObject(
        record,
        undefined,
        language,
        missing,
        '',
      );
      fields.forEach((field) => {
        if (!(field in record) && !missing.includes(field)) {
          missing.push(field);
        }
      });
      if (language === 'en') {
        localized.translationLanguage = 'en';
        localized.untranslatedFields = missing;
      }
      return localized as T;
    });
  }

  private localizeObject(
    value: object,
    englishValue: object | undefined,
    language: SiteLanguage,
    missing: string[],
    prefix: string,
  ): Record<string, unknown> {
    const record = value as Record<string, unknown>;
    const englishRecord = englishValue as Record<string, unknown> | undefined;

    return Object.fromEntries(
      Object.entries(record)
        .filter(([key]) => !key.endsWith('_en'))
        .map(([key, item]) => {
          const path = prefix ? `${prefix}.${key}` : key;
          const englishItem =
            englishRecord?.[key] ??
            record[`${key}_en`] ??
            record[`${this.toSnakeCase(key)}_en`];
          return [
            key,
            this.localizeValue(key, path, item, englishItem, language, missing),
          ];
        }),
    );
  }

  private localizeValue(
    key: string,
    path: string,
    value: unknown,
    englishValue: unknown,
    language: SiteLanguage,
    missing: string[],
  ): unknown {
    if (value instanceof Date || typeof value !== 'string') {
      if (Array.isArray(value)) {
        const englishArray = Array.isArray(englishValue) ? englishValue : [];
        return value.map((item, index) =>
          item && typeof item === 'object' && !Array.isArray(item)
            ? this.localizeObject(
                item,
                englishArray[index] &&
                  typeof englishArray[index] === 'object' &&
                  !Array.isArray(englishArray[index])
                  ? englishArray[index]
                  : undefined,
                language,
                missing,
                `${path}.${index}`,
              )
            : this.localizeValue(
                key,
                `${path}.${index}`,
                item,
                englishArray[index],
                language,
                missing,
              ),
        );
      }
      if (value && typeof value === 'object') {
        return this.localizeObject(
          value,
          englishValue &&
            typeof englishValue === 'object' &&
            !Array.isArray(englishValue)
            ? englishValue
            : undefined,
          language,
          missing,
          path,
        );
      }
      return value;
    }

    if (
      NON_CONTENT_FIELDS.has(key) ||
      value.trim() === '' ||
      /^-?\d+(?:\.\d+)?$/u.test(value.trim())
    ) {
      return value;
    }

    if (language === 'vi') return value;
    if (typeof englishValue === 'string' && englishValue.trim()) {
      return englishValue;
    }
    missing.push(path);
    return null;
  }

  private toSnakeCase(value: string): string {
    return value.replace(/[A-Z]/gu, (letter) => `_${letter.toLowerCase()}`);
  }
}
