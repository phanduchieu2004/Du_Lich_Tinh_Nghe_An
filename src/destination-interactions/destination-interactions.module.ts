import { Module } from '@nestjs/common';
import { UserAuthModule } from '../user-auth/user-auth.module.js';
import { DestinationInteractionsController } from './destination-interactions.controller.js';
import { DestinationInteractionsService } from './destination-interactions.service.js';

@Module({
  imports: [UserAuthModule],
  controllers: [DestinationInteractionsController],
  providers: [DestinationInteractionsService],
})
export class DestinationInteractionsModule {}
