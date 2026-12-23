import { Module } from '@nestjs/common';
import { TaiNguyenModule } from '../tai-nguyen/tai-nguyen-mo-dun.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu-mo-dun.js';
import { BanDoController } from './ban-do-bo-dieu-khien.js';
import { BanDoService } from './ban-do-dich-vu.js';
import { MapCatalogService } from './ban-do-danh-muc-dich-vu.js';
import { MapRoutingService } from './ban-do-dinh-tuyen-dich-vu.js';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import { AdminModule } from '../admin/quan-tri-mo-dun.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';

@Module({
  imports: [TaiNguyenModule, NgonNguModule, UserAuthModule, AdminModule],
  controllers: [BanDoController],
  providers: [
    BanDoService,
    MapCatalogService,
    MapRoutingService,
    UserOrAdminSessionGuard,
  ],
  exports: [MapCatalogService, MapRoutingService],
})
export class BanDoModule {}
