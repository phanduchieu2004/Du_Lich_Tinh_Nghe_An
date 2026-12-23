import { Module } from '@nestjs/common';
import { CsdlVhttdlService } from './dich-vu/csdl-vhttdl-dich-vu.js';
import { TaiNguyenController } from './tai-nguyen-bo-dieu-khien.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu-mo-dun.js';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';
import { AdminModule } from '../admin/quan-tri-mo-dun.js';

@Module({
  imports: [NgonNguModule, UserAuthModule, AdminModule],
  controllers: [TaiNguyenController],
  providers: [CsdlVhttdlService, UserOrAdminSessionGuard],
  exports: [CsdlVhttdlService],
})
export class TaiNguyenModule {}
