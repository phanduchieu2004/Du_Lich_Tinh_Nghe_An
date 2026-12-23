import { Module } from '@nestjs/common';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import { DestinationInteractionsController } from './diem-den-tuong-tac-bo-dieu-khien.js';
import { DestinationInteractionsService } from './diem-den-tuong-tac-dich-vu.js';

@Module({
  imports: [UserAuthModule],
  controllers: [DestinationInteractionsController],
  providers: [DestinationInteractionsService],
})
export class DestinationInteractionsModule {}
