import { Module } from '@nestjs/common';
import { BanDoModule } from '../ban-do/ban-do.module.js';
import { TourismAssistantController } from './tro-ly.controller.js';
import { TourismAssistantService } from './tro-ly.service.js';
import { UserAuthModule } from '../user-auth/user-auth.module.js';

@Module({
  imports: [BanDoModule, UserAuthModule],
  controllers: [TourismAssistantController],
  providers: [TourismAssistantService],
})
export class TourismAssistantModule {}
