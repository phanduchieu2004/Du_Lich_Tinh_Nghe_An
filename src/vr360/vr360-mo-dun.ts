import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/quan-tri-mo-dun.js';
import { Vr360ApiController } from './vr360-api-bo-dieu-khien.js';

@Module({
  imports: [AdminModule],
  controllers: [Vr360ApiController],
})
export class Vr360Module {}
