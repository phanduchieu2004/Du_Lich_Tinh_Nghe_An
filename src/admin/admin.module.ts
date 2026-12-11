import { Module } from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminPlaceEditorService } from './admin-place-editor.service.js';
import { AreaManagerService } from './area-manager.service.js';
import { AreaManagerContentProposalService } from './area-manager-content-proposal.service.js';
import {
  AdminAreaManagerController,
  AreaManagerAuthController,
  AreaManagerManagementController,
  AdminAreaManagerContentProposalController,
  AdminAreaManagerContentProposalPageController,
  AreaManagerPageController,
  AreaManagerSessionGuard,
} from './area-manager.controller.js';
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
  ],
  exports: [
    AdminAuthService,
    AdminSessionGuard,
    AreaManagerSessionGuard,
    AreaManagerService,
    AreaManagerContentProposalService,
    TestService,
  ],
})
export class AdminModule {}
