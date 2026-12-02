import { Module } from '@nestjs/common';
import { ApiController, ApiDevelopmentGuard } from './api.controller.js';
import { TestController } from './test.controller.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu.module.js';
import { AdminModule } from '../admin/admin.module.js';
import { UserAuthModule } from '../user-auth/user-auth.module.js';
import { UserOrAdminSessionGuard } from '../user-auth/user-or-admin-session.guard.js';
import {
  HandbookManagementGuard,
  HandbookController,
  HandbookPageController,
} from './handbook.controller.js';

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
