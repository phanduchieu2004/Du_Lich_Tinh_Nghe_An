import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  ForbiddenException,
  Get,
  Injectable,
  Post,
  Render,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AdminAuthService } from '../admin/admin-auth.service.js';
import {
  UserAuthService,
  type AuthenticatedUser,
} from './user-auth.service.js';

export interface UserAuthenticatedRequest extends Request {
  authenticatedUser?: AuthenticatedUser;
}

@Injectable()
export class UserSessionGuard implements CanActivate {
  constructor(private readonly userAuthService: UserAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<UserAuthenticatedRequest>();
    const user = await this.userAuthService.getUserForRequest(request);
    if (!user) {
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để sử dụng chức năng này.',
      );
    }
    request.authenticatedUser = user;
    return true;
  }
}

@Controller('api/user')
export class UserAuthController {
  constructor(private readonly userAuthService: UserAuthService) {}

  @Post('register')
  async register(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    const result = await this.userAuthService.register(
      input.fullName,
      input.email,
      input.password,
    );
    this.setSessionCookie(response, result.token);
    return { ok: true };
  }

  @Post('login')
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    const rememberMe = input.rememberMe ?? false;
    if (typeof rememberMe !== 'boolean') {
      throw new BadRequestException('Tùy chọn ghi nhớ đăng nhập không hợp lệ.');
    }
    const result = await this.userAuthService.login(
      input.email,
      input.password,
      rememberMe,
    );
    if (!result) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }
    this.setSessionCookie(response, result.token, rememberMe);
    return { ok: true };
  }

  @Get('session')
  async session(@Req() request: Request) {
    const user = await this.userAuthService.getUserForRequest(request);
    if (!user) throw new UnauthorizedException();
    return user;
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    if (request.headers['x-user-request'] !== '1') {
      throw new ForbiddenException('Yêu cầu đăng xuất không hợp lệ.');
    }
    await this.userAuthService.logout(request);
    response.clearCookie(UserAuthService.cookieName, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
    return { ok: true };
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu đăng nhập không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }

  private setSessionCookie(
    response: Response,
    token: string,
    rememberMe = false,
  ): void {
    response.clearCookie(AdminAuthService.cookieName, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
    response.cookie(UserAuthService.cookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      ...(rememberMe
        ? { maxAge: UserAuthService.rememberedSessionTtlMs }
        : {}),
    });
  }
}

@Controller()
export class UserPortalController {
  constructor(private readonly userAuthService: UserAuthService) {}

  @Get('dang-nhap')
  @Render('user-login')
  loginPage(@Req() request: Request): { redirectTo: string } {
    return { redirectTo: this.safeReturnPath(request.query.returnTo) };
  }

  @Get('dang-ky')
  @Render('user-register')
  registerPage(): Record<string, never> {
    return {};
  }

  @Get('tai-khoan')
  async accountPage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const user = await this.userAuthService.getUserForRequest(request);
    if (!user) {
      response.redirect('/dang-nhap');
      return;
    }
    response.render('user-account', { user });
  }

  private safeReturnPath(value: unknown): string {
    if (
      typeof value !== 'string' ||
      value.length > 2048 ||
      !value.startsWith('/') ||
      value.startsWith('//')
    ) {
      return '/tai-khoan';
    }
    try {
      const url = new URL(value, 'http://localhost');
      if (url.origin !== 'http://localhost') return '/tai-khoan';
      return `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return '/tai-khoan';
    }
  }
}
