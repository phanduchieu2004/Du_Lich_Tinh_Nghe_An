import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  parseSiteUiLanguage,
  type SiteUiLanguage,
  SiteUiTranslationsService,
} from '../ngon-ngu/trang-giao-dien-ban-dich-dich-vu.js';
import { AdminSessionGuard } from './quan-tri-bo-dieu-khien.js';

const LANGUAGES: SiteUiLanguage[] = ['vi', 'en', 'lo'];
const MAX_TRANSLATION_LENGTH = 10_000;

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@Controller('api/admin/site-ui-translations')
@UseGuards(AdminSessionGuard)
export class AdminSiteUiTranslationsController {
  constructor(
    private readonly translationsService: SiteUiTranslationsService,
  ) {}

  @Get('pages')
  getPageFilters(@Query('lang') language?: string) {
    return this.translationsService.getAdminPages(
      parseSiteUiLanguage(language),
    );
  }

  @Get()
  getTranslations() {
    return this.translationsService.getAdminTranslations();
  }

  @Patch()
  updateTranslation(@Body() body: unknown) {
    const input = this.readInput(body);
    return this.translationsService.updateAdminTranslation(
      input.key,
      input.translations,
    );
  }

  private readInput(body: unknown): {
    key: string;
    translations: Record<SiteUiLanguage, string>;
  } {
    if (!isObjectRecord(body)) {
      throw new BadRequestException('Dữ liệu bản dịch không hợp lệ.');
    }

    if (typeof body.key !== 'string' || body.key.length === 0) {
      throw new BadRequestException('Khóa bản dịch không hợp lệ.');
    }

    const translations: Record<SiteUiLanguage, string> = {
      vi: '',
      en: '',
      lo: '',
    };
    for (const language of LANGUAGES) {
      const value = body[language];
      if (typeof value !== 'string' || value.length > MAX_TRANSLATION_LENGTH) {
        throw new BadRequestException(
          `Nội dung ${language} phải là văn bản không quá ${MAX_TRANSLATION_LENGTH} ký tự.`,
        );
      }
      translations[language] = value;
    }

    if (LANGUAGES.every((language) => !translations[language].trim())) {
      throw new BadRequestException('Cần có ít nhất một nội dung bản dịch.');
    }

    return { key: body.key, translations };
  }
}
