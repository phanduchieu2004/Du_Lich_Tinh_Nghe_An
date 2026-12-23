import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  ForbiddenException,
  Get,
  Injectable,
  Patch,
  Post,
  Render,
  Req,
  Res,
  UploadedFile,
  UnauthorizedException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import type { Express } from 'express';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import {
  UserAuthService,
  type AuthenticatedUser,
} from './nguoi-dung-xac-thuc-dich-vu.js';
import { getNationalityOptions } from './quoc-tich.js';
import {
  MAX_PROFILE_AVATAR_BYTES,
  PROFILE_AVATAR_TYPES,
} from './ho-so-anh-dai-dien.js';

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
      input.nationalityCode,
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

  @Get('profile')
  @UseGuards(UserSessionGuard)
  profile(@Req() request: UserAuthenticatedRequest): AuthenticatedUser {
    return request.authenticatedUser!;
  }

  @Patch('profile')
  @UseGuards(UserSessionGuard)
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { files: 1, fileSize: MAX_PROFILE_AVATAR_BYTES },
      fileFilter: (_request, file, callback) => {
        if (!PROFILE_AVATAR_TYPES.has(file.mimetype.toLowerCase())) {
          callback(
            new BadRequestException('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async updateProfile(
    @Req() request: UserAuthenticatedRequest,
    @Body() body: unknown,
    @UploadedFile() avatar?: Express.Multer.File,
  ): Promise<AuthenticatedUser> {
    if (request.headers['x-user-request'] !== '1') {
      throw new ForbiddenException('Yêu cầu cập nhật tài khoản không hợp lệ.');
    }
    return this.userAuthService.updateOwnProfile(
      request.authenticatedUser!.id,
      body,
      avatar,
    );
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
      ...(rememberMe ? { maxAge: UserAuthService.rememberedSessionTtlMs } : {}),
    });
  }
}

@Controller()
export class UserPortalController {
  constructor(private readonly userAuthService: UserAuthService) {}

  @Get('dang-nhap')
  @Render('nguoi-dung-dang-nhap')
  loginPage(@Req() request: Request): { redirectTo: string } {
    return { redirectTo: this.safeReturnPath(request.query.returnTo) };
  }

  @Get('dang-ky')
  @Render('nguoi-dung-dang-ky')
  registerPage(@Req() request: Request) {
    return {
      nationalityOptions: getNationalityOptions(request.query.lang),
    };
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
    response.render('tai-khoan-ho-so', {
      profileRole: 'user',
      nationalityOptions: getNationalityOptions(request.query.lang),
    });
  }

  private safeReturnPath(value: unknown): string {
    if (
      typeof value !== 'string' ||
      value.length > 2048 ||
      !value.startsWith('/') ||
      value.startsWith('//')
    ) {
      return '/';
    }
    try {
      const url = new URL(value, 'http://localhost');
      if (url.origin !== 'http://localhost') return '/';
      return `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return '/';
    }
  }
}
