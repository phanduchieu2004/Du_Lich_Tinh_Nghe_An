import { Module } from '@nestjs/common';
import { BilingualContentService } from './ngon-ngu-dich-vu.js';
import { SiteUiTranslationsController } from './trang-giao-dien-ban-dich-bo-dieu-khien.js';
import { SiteUiTranslationsService } from './trang-giao-dien-ban-dich-dich-vu.js';

@Module({
  controllers: [SiteUiTranslationsController],
  providers: [BilingualContentService, SiteUiTranslationsService],
  exports: [BilingualContentService, SiteUiTranslationsService],
})
export class NgonNguModule {}
