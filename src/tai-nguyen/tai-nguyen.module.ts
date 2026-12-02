import { Module } from '@nestjs/common';
import { CsdlVhttdlService } from './dich-vu/csdl-vhttdl.service.js';
import { TaiNguyenController } from './tai-nguyen.controller.js';
import { NgonNguModule } from '../ngon-ngu/ngon-ngu.module.js';
import { UserAuthModule } from '../user-auth/user-auth.module.js';
import { UserOrAdminSessionGuard } from '../user-auth/user-or-admin-session.guard.js';
import { AdminModule } from '../admin/admin.module.js';

@Module({
  imports: [NgonNguModule, UserAuthModule, AdminModule],
  controllers: [TaiNguyenController],
  providers: [CsdlVhttdlService, UserOrAdminSessionGuard],
  exports: [CsdlVhttdlService],
})
export class TaiNguyenModule {}
