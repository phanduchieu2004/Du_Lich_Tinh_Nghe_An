import { Module } from '@nestjs/common';
import { ApiController, ApiDevelopmentGuard } from './api-bo-dieu-khien.js';
import { TestController } from './kiem-thu-bo-dieu-khien.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu-mo-dun.js';
import { AdminModule } from '../admin/quan-tri-mo-dun.js';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';
import {
  HandbookManagementGuard,
  HandbookController,
  HandbookPageController,
} from './handbook-bo-dieu-khien.js';

@Module({
  imports: [NgonNguModule, AdminModule, UserAuthModule],
  controllers: [
    TestController,
    ApiController,
    HandbookController,
    HandbookPageController,
  ],
  providers: [
    ApiDevelopmentGuard,
    HandbookManagementGuard,
    UserOrAdminSessionGuard,
  ],
})
export class TestModule {}
