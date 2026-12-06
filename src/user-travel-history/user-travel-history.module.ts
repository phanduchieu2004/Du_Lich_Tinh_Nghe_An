import { Module } from '@nestjs/common';
import { UserAuthModule } from '../user-auth/user-auth.module.js';
import {
  UserTravelHistoryApiController,
  UserTravelHistoryPageController,
} from './user-travel-history.controller.js';
import { UserTravelHistoryService } from './user-travel-history.service.js';

@Module({
  imports: [UserAuthModule],
  controllers: [
    UserTravelHistoryApiController,
    UserTravelHistoryPageController,
  ],
  providers: [UserTravelHistoryService],
})
export class UserTravelHistoryModule {}
