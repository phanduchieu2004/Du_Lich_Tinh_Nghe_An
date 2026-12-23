import { Controller, Get, Header, Query } from '@nestjs/common';
import {
  parseSiteUiLanguage,
  SiteUiTranslationsService,
} from './trang-giao-dien-ban-dich-dich-vu.js';

@Controller('api/site-ui-translations')
export class SiteUiTranslationsController {
  constructor(
    private readonly translationsService: SiteUiTranslationsService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  getTranslations(@Query('lang') language?: string) {
    return this.translationsService.getTranslations(
      parseSiteUiLanguage(language),
    );
  }

  @Get('database-columns')
  @Header('Cache-Control', 'no-store')
  getDatabaseColumnLabels(@Query('lang') language?: string) {
    return this.translationsService.getDatabaseColumnLabels(
      parseSiteUiLanguage(language),
    );
  }
}
