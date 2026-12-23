import { Module } from '@nestjs/common';
import { AdminAuthService } from './quan-tri-xac-thuc-dich-vu.js';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { AreaManagerService } from './khu-vuc-quan-ly-dich-vu.js';
import { AreaManagerContentProposalService } from './khu-vuc-quan-ly-noi-dung-de-xuat-dich-vu.js';
import {
  AdminAreaManagerController,
  AreaManagerAuthController,
  AreaManagerManagementController,
  AdminAreaManagerContentProposalController,
  AdminAreaManagerContentProposalPageController,
  AreaManagerPageController,
  AreaManagerSessionGuard,
} from './khu-vuc-quan-ly-bo-dieu-khien.js';
import { TestService } from '../test/kiem-thu-dich-vu.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu-mo-dun.js';
import {
  AdminAuthController,
  AdminManagementController,
  AdminPageController,
  AdminSessionGuard,
} from './quan-tri-bo-dieu-khien.js';
import { AdminSiteUiTranslationsController } from './quan-tri-trang-giao-dien-ban-dich-bo-dieu-khien.js';
import { ApiManagementController } from './api-management/quan-ly-api-bo-dieu-khien.js';
import { ApiManagementService } from './api-management/quan-ly-api-dich-vu.js';
import { join } from 'node:path';

@Module({
  imports: [NgonNguModule],
  controllers: [
    AdminPageController,
    AdminAuthController,
    AdminManagementController,
    ApiManagementController,
    AdminSiteUiTranslationsController,
    AreaManagerPageController,
    AdminAreaManagerController,
    AreaManagerAuthController,
    AreaManagerManagementController,
    AdminAreaManagerContentProposalController,
    AdminAreaManagerContentProposalPageController,
  ],
  providers: [
    AdminAuthService,
    AdminPlaceEditorService,
    AreaManagerService,
    AreaManagerContentProposalService,
    AreaManagerSessionGuard,
    AdminSessionGuard,
    TestService,
    {
      provide: ApiManagementService,
      useFactory: () =>
        new ApiManagementService(
          join(process.cwd(), 'database', 'admin-api-management.json'),
          join(process.cwd(), 'docs', 'openapi.json'),
        ),
    },
  ],
  exports: [
    AdminAuthService,
    AdminSessionGuard,
    AreaManagerSessionGuard,
    AreaManagerService,
    AreaManagerContentProposalService,
    TestService,
    ApiManagementService,
  ],
})
export class AdminModule {}
