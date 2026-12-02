import { Module } from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminPlaceEditorService } from './admin-place-editor.service.js';
import { TestService } from '../test/test.service.js';
import {
  AdminAuthController,
  AdminManagementController,
  AdminPageController,
  AdminSessionGuard,
} from './admin.controller.js';

@Module({
  controllers: [
    AdminPageController,
    AdminAuthController,
    AdminManagementController,
  ],
  providers: [
    AdminAuthService,
    AdminPlaceEditorService,
    AdminSessionGuard,
    TestService,
  ],
  exports: [AdminAuthService, AdminSessionGuard, TestService],
})
export class AdminModule {}
