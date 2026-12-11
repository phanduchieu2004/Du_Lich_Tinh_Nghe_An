import { Module } from '@nestjs/common';
import { BilingualContentService } from './ngon-ngu.service.js';
import { SiteUiTranslationsController } from './site-ui-translations.controller.js';
import { SiteUiTranslationsService } from './site-ui-translations.service.js';

@Module({
  controllers: [SiteUiTranslationsController],
  providers: [BilingualContentService, SiteUiTranslationsService],
  exports: [BilingualContentService, SiteUiTranslationsService],
})
export class NgonNguModule {}
