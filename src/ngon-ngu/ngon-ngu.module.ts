import { Module } from '@nestjs/common';
import { BilingualContentService } from './ngon-ngu.service.js';

@Module({
  providers: [BilingualContentService],
  exports: [BilingualContentService],
})
export class NgonNguModule {}
