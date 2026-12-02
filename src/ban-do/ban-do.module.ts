import { Module } from '@nestjs/common';
import { TaiNguyenModule } from '../tai-nguyen/tai-nguyen.module.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu.module.js';
import { BanDoController } from './ban-do.controller.js';
import { BanDoService } from './ban-do.service.js';
import { MapCatalogService } from './map-catalog.service.js';
import { MapRoutingService } from './map-routing.service.js';
import { UserAuthModule } from '../user-auth/user-auth.module.js';
import { AdminModule } from '../admin/admin.module.js';
import { UserOrAdminSessionGuard } from '../user-auth/user-or-admin-session.guard.js';

@Module({
  imports: [TaiNguyenModule, NgonNguModule, UserAuthModule, AdminModule],
  controllers: [BanDoController],
  providers: [
    BanDoService,
    MapCatalogService,
    MapRoutingService,
    UserOrAdminSessionGuard,
  ],
  exports: [MapCatalogService],
})
export class BanDoModule {}
