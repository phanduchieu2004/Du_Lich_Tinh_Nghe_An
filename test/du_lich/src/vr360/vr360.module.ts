import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module.js';
import { Vr360ApiController } from './vr360-api.controller.js';

@Module({
  imports: [AdminModule],
  controllers: [Vr360ApiController],
})
export class Vr360Module {}
