import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppController } from './ung-dung.bo-dieu-khien.js';
import { BanDoModule } from './ban-do/ban-do-mo-dun.js';
import { AdminModule } from './admin/quan-tri-mo-dun.js';
import { MediaModule } from './media/phuong-tien-mo-dun.js';
import { TaiNguyenModule } from './tai-nguyen/tai-nguyen-mo-dun.js';
import { TestModule } from './test/kiem-thu-mo-dun.js';
import { UserAuthModule } from './user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import { UserTravelHistoryModule } from './user-travel-history/nguoi-dung-travel-lich-su-mo-dun.js';
import { TourismAssistantModule } from './tro-ly/tro-ly-mo-dun.js';
import { DestinationInteractionsModule } from './destination-interactions/diem-den-tuong-tac-mo-dun.js';
import { Vr360Module } from './vr360/vr360-mo-dun.js';
import { NgonNguModule } from './ngon-ngu/ngon-ngu-mo-dun.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

const envFilePath = join(dirname(fileURLToPath(import.meta.url)), '..', '.env');

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'du_lich',
    }),
    BanDoModule,
    AdminModule,
    MediaModule,
    TaiNguyenModule,
    TestModule,
    UserAuthModule,
    UserTravelHistoryModule,
    DestinationInteractionsModule,
    TourismAssistantModule,
    Vr360Module,
    NgonNguModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
