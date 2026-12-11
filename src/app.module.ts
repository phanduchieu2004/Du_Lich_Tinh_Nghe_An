import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppController } from './app.controller.js';
import { BanDoModule } from './ban-do/ban-do.module.js';
import { AdminModule } from './admin/admin.module.js';
import { MediaModule } from './media/media.module.js';
import { TaiNguyenModule } from './tai-nguyen/tai-nguyen.module.js';
import { TestModule } from './test/test.module.js';
import { UserAuthModule } from './user-auth/user-auth.module.js';
import { UserTravelHistoryModule } from './user-travel-history/user-travel-history.module.js';
import { TourismAssistantModule } from './tro-ly/tro-ly.module.js';
import { DestinationInteractionsModule } from './destination-interactions/destination-interactions.module.js';
import { Vr360Module } from './vr360/vr360.module.js';
import { NgonNguModule } from './ngon-ngu/ngon-ngu.module.js';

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
