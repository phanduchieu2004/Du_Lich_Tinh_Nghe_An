import { BadRequestException, Injectable } from '@nestjs/common';

export type SiteLanguage = 'vi' | 'en' | 'lo';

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
  if (value === 'en' || value === 'lo') return value;
  throw new BadRequestException('Ngôn ngữ chỉ hỗ trợ vi, en hoặc lo.');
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
      if (language !== 'vi') {
        localized.translationLanguage = language;
        localized.untranslatedFields = missing;
      }
      return localized as T;
    });
  }

  private localizeObject(
    value: object,
    localizedValue: object | undefined,
    language: SiteLanguage,
    missing: string[],
    prefix: string,
  ): Record<string, unknown> {
    const record = value as Record<string, unknown>;
    const localizedRecord = localizedValue as
      | Record<string, unknown>
      | undefined;

    return Object.fromEntries(
      Object.entries(record)
        .filter(
          ([key]) =>
            !key.endsWith('_en') &&
            !key.endsWith('_lo') &&
            !key.endsWith('_lao') &&
            !key.endsWith('_tieng_lao'),
        )
        .map(([key, item]) => {
          const path = prefix ? `${prefix}.${key}` : key;
          const alternateLanguageValue =
            language === 'en'
              ? (localizedRecord?.[key] ??
                record[`${key}_en`] ??
                record[`${this.toSnakeCase(key)}_en`])
              : language === 'lo'
                ? (localizedRecord?.[key] ??
                  record[`${key}_lo`] ??
                  record[`${key}_lao`] ??
                  record[`${key}_tieng_lao`] ??
                  record[`${this.toSnakeCase(key)}_lo`] ??
                  record[`${this.toSnakeCase(key)}_lao`] ??
                  record[`${this.toSnakeCase(key)}_tieng_lao`])
                : undefined;
          return [
            key,
            this.localizeValue(
              key,
              path,
              item,
              alternateLanguageValue,
              language,
              missing,
            ),
          ];
        }),
    );
  }

  private localizeValue(
    key: string,
    path: string,
    value: unknown,
    localizedValue: unknown,
    language: SiteLanguage,
    missing: string[],
  ): unknown {
    if (value instanceof Date || typeof value !== 'string') {
      if (Array.isArray(value)) {
        const localizedArray = Array.isArray(localizedValue)
          ? localizedValue
          : [];
        return value.map((item, index) =>
          item && typeof item === 'object' && !Array.isArray(item)
            ? this.localizeObject(
                item,
                localizedArray[index] &&
                  typeof localizedArray[index] === 'object' &&
                  !Array.isArray(localizedArray[index])
                  ? localizedArray[index]
                  : undefined,
                language,
                missing,
                `${path}.${index}`,
              )
            : this.localizeValue(
                key,
                `${path}.${index}`,
                item,
                localizedArray[index],
                language,
                missing,
              ),
        );
      }
      if (value && typeof value === 'object') {
        return this.localizeObject(
          value,
          localizedValue &&
            typeof localizedValue === 'object' &&
            !Array.isArray(localizedValue)
            ? localizedValue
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
    if (typeof localizedValue === 'string' && localizedValue.trim()) {
      return localizedValue;
    }
    missing.push(path);
    return null;
  }

  private toSnakeCase(value: string): string {
    return value.replace(/[A-Z]/gu, (letter) => `_${letter.toLowerCase()}`);
  }
}
