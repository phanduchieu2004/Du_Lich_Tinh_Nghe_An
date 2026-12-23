import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { UserAuthService } from './nguoi-dung-xac-thuc-dich-vu.js';

@Injectable()
export class UserOrAdminSessionGuard implements CanActivate {
  constructor(
    private readonly userAuthService: UserAuthService,
    private readonly adminAuthService: AdminAuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = await this.userAuthService.getUserForRequest(request);
    const admin = user
      ? null
      : await this.adminAuthService.getAdminForRequest(request);
    if (!user && !admin) {
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để sử dụng chức năng này.',
      );
    }
    return true;
  }
}
