import { Module } from '@nestjs/common';
import { BanDoModule } from '../ban-do/ban-do-mo-dun.js';
import { TourismAssistantController } from './tro-ly-bo-dieu-khien.js';
import { TourismAssistantService } from './tro-ly-dich-vu.js';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';

@Module({
  imports: [BanDoModule, UserAuthModule],
  controllers: [TourismAssistantController],
  providers: [TourismAssistantService],
})
export class TourismAssistantModule {}
