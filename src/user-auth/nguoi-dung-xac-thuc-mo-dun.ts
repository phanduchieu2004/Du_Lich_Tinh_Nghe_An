import { Module } from '@nestjs/common';
import {
  UserAuthController,
  UserPortalController,
  UserSessionGuard,
} from './nguoi-dung-xac-thuc-bo-dieu-khien.js';
import { UserAuthService } from './nguoi-dung-xac-thuc-dich-vu.js';

@Module({
  controllers: [UserAuthController, UserPortalController],
  providers: [UserAuthService, UserSessionGuard],
  exports: [UserAuthService, UserSessionGuard],
})
export class UserAuthModule {}
