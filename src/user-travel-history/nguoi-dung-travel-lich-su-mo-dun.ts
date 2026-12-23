import { Module } from '@nestjs/common';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import {
  UserTravelHistoryApiController,
  UserTravelHistoryPageController,
} from './nguoi-dung-travel-lich-su-bo-dieu-khien.js';
import { UserTravelHistoryService } from './nguoi-dung-travel-lich-su-dich-vu.js';

@Module({
  imports: [UserAuthModule],
  controllers: [
    UserTravelHistoryApiController,
    UserTravelHistoryPageController,
  ],
  providers: [UserTravelHistoryService],
})
export class UserTravelHistoryModule {}
