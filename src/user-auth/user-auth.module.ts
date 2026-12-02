import { Module } from '@nestjs/common';
import {
  UserAuthController,
  UserPortalController,
  UserSessionGuard,
} from './user-auth.controller.js';
import { UserAuthService } from './user-auth.service.js';

@Module({
  controllers: [UserAuthController, UserPortalController],
  providers: [UserAuthService, UserSessionGuard],
  exports: [UserAuthService, UserSessionGuard],
})
export class UserAuthModule {}
