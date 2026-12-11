import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { Pool } from 'pg';
import { hashPassword, verifyPassword } from '../admin/password-hasher.js';
import { isNationalityCode } from './nationalities.js';
import { storeProfileAvatar } from './profile-avatar.js';

const SESSION_COOKIE = 'user_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const REMEMBERED_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  nationality_code: string | null;
  avatar_url: string | null;
  password_hash: string;
  is_active: boolean;
  locked_until: Date | null;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  nationalityCode: string | null;
  avatarUrl: string | null;
}

@Injectable()
export class UserAuthService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    if (!this.configService.get<string>('DB_PASSWORD')) return;
    await this.getPool().query(
      `ALTER TABLE public.users
       ADD COLUMN IF NOT EXISTS nationality_code VARCHAR(2),
       ADD COLUMN IF NOT EXISTS avatar_url TEXT`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async login(
    emailInput: unknown,
    passwordInput: unknown,
    rememberMe = false,
  ): Promise<{ token: string; user: AuthenticatedUser } | null> {
    if (
      typeof emailInput !== 'string' ||
      typeof passwordInput !== 'string' ||
      passwordInput.length > 128
    ) {
      return null;
    }

    const result = await this.getPool().query<UserRecord>(
      `SELECT id, email, full_name, phone, nationality_code, avatar_url,
              password_hash,
              is_active, locked_until
       FROM public.users
       WHERE email = $1`,
      [emailInput.trim().toLowerCase()],
    );
    const user = result.rows[0];
    const isLocked =
      user?.locked_until !== null &&
      user?.locked_until !== undefined &&
      new Date(user.locked_until).getTime() > Date.now();
    const validPassword = await verifyPassword(
      passwordInput,
      user?.password_hash,
    );

    if (!user || !user.is_active || isLocked || !validPassword) {
      if (user && user.is_active && !isLocked) {
        await this.getPool().query(
          `UPDATE public.users
           SET failed_login_attempts = failed_login_attempts + 1,
               locked_until = CASE
                 WHEN failed_login_attempts + 1 >= 5
                   THEN NOW() + INTERVAL '15 minutes'
                 ELSE NULL
               END,
               updated_at = NOW()
           WHERE id = $1`,
          [user.id],
        );
      }
      return null;
    }

    await this.getPool().query(
      `UPDATE public.users
       SET failed_login_attempts = 0, locked_until = NULL, updated_at = NOW()
       WHERE id = $1`,
      [user.id],
    );
    return this.createSession(user, rememberMe);
  }

  async register(
    fullNameInput: unknown,
    emailInput: unknown,
    passwordInput: unknown,
    nationalityInput: unknown,
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    if (
      typeof fullNameInput !== 'string' ||
      typeof emailInput !== 'string' ||
      typeof passwordInput !== 'string'
    ) {
      throw new BadRequestException('Thông tin đăng ký không hợp lệ.');
    }
    if (!isNationalityCode(nationalityInput)) {
      throw new BadRequestException('Quốc tịch không hợp lệ.');
    }

    const fullName = fullNameInput.trim();
    const email = emailInput.trim().toLowerCase();
    if (!fullName || fullName.length > 200) {
      throw new BadRequestException('Họ tên phải có từ 1 đến 200 ký tự.');
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new BadRequestException('Email không hợp lệ.');
    }
    if (passwordInput.length < 8 || passwordInput.length > 128) {
      throw new BadRequestException('Mật khẩu phải có từ 8 đến 128 ký tự.');
    }

    const passwordHash = await hashPassword(passwordInput);
    let user: Pick<
      UserRecord,
      'id' | 'email' | 'full_name' | 'phone' | 'nationality_code' | 'avatar_url'
    >;
    try {
      const result = await this.getPool().query<
        Pick<
          UserRecord,
          | 'id'
          | 'email'
          | 'full_name'
          | 'phone'
          | 'nationality_code'
          | 'avatar_url'
        >
      >(
        `INSERT INTO public.users
           (full_name, email, password_hash, nationality_code, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         RETURNING id, email, full_name, phone, nationality_code, avatar_url`,
        [fullName, email, passwordHash, nationalityInput],
      );
      user = result.rows[0]!;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        throw new ConflictException(
          'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.',
        );
      }
      throw error;
    }

    return this.createSession(user);
  }

  private async createSession(
    user: Pick<
      UserRecord,
      'id' | 'email' | 'full_name' | 'nationality_code' | 'phone' | 'avatar_url'
    >,
    rememberMe = false,
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    const token = randomBytes(32).toString('base64url');
    const ttlMs = rememberMe ? REMEMBERED_SESSION_TTL_MS : SESSION_TTL_MS;
    await this.getPool().query(
      'DELETE FROM public.user_sessions WHERE expires_at <= NOW()',
    );
    await this.getPool().query(
      `INSERT INTO public.user_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + ($3::double precision * INTERVAL '1 millisecond'))`,
      [user.id, this.hashToken(token), ttlMs],
    );

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        nationalityCode: user.nationality_code,
        avatarUrl: user.avatar_url,
      },
    };
  }

  async getUserForRequest(request: Request): Promise<AuthenticatedUser | null> {
    const token = this.getCookie(request);
    if (!token) return null;
    const result = await this.getPool().query<{
      id: string;
      email: string;
      full_name: string;
      phone: string | null;
      nationality_code: string | null;
      avatar_url: string | null;
    }>(
      `SELECT account.id, account.email, account.full_name, account.phone,
              account.nationality_code, account.avatar_url
       FROM public.user_sessions AS session
       JOIN public.users AS account ON account.id = session.user_id
       WHERE session.token_hash = $1
         AND session.expires_at > NOW()
         AND account.is_active = TRUE`,
      [this.hashToken(token)],
    );
    const user = result.rows[0];
    return user
      ? {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          phone: user.phone,
          nationalityCode: user.nationality_code,
          avatarUrl: user.avatar_url,
        }
      : null;
  }

  async updateOwnProfile(
    userId: string,
    input: unknown,
    avatarFile?: { buffer: Buffer; mimetype: string; size: number },
  ): Promise<AuthenticatedUser> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Thông tin tài khoản không hợp lệ.');
    }
    const values = input as Record<string, unknown>;
    if (
      typeof values.fullName !== 'string' ||
      typeof values.email !== 'string'
    ) {
      throw new BadRequestException('Vui lòng nhập họ tên và email.');
    }
    const fullName = values.fullName.trim();
    const email = values.email.trim().toLowerCase();
    const phone = typeof values.phone === 'string' ? values.phone.trim() : '';
    const nationalityCode =
      values.nationalityCode === '' || values.nationalityCode === null
        ? null
        : values.nationalityCode;
    const newPassword =
      typeof values.newPassword === 'string' ? values.newPassword : '';
    const currentPassword =
      typeof values.currentPassword === 'string' ? values.currentPassword : '';

    if (!fullName || fullName.length > 200) {
      throw new BadRequestException('Họ tên phải có từ 1 đến 200 ký tự.');
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new BadRequestException('Email không hợp lệ.');
    }
    if (phone.length > 40) {
      throw new BadRequestException(
        'Số điện thoại không được vượt quá 40 ký tự.',
      );
    }
    if (nationalityCode !== null && !isNationalityCode(nationalityCode)) {
      throw new BadRequestException('Quốc tịch không hợp lệ.');
    }
    if (newPassword && (newPassword.length < 8 || newPassword.length > 128)) {
      throw new BadRequestException('Mật khẩu mới phải có từ 8 đến 128 ký tự.');
    }
    if (currentPassword.length > 128) {
      throw new BadRequestException('Mật khẩu hiện tại không hợp lệ.');
    }

    const current = await this.getPool().query<{
      password_hash: string;
      avatar_url: string | null;
    }>(
      `SELECT password_hash, avatar_url
         FROM public.users
         WHERE id = $1 AND is_active = TRUE`,
      [userId],
    );
    const account = current.rows[0];
    if (!account) {
      throw new BadRequestException('Không tìm thấy tài khoản đang hoạt động.');
    }
    if (
      newPassword &&
      (!currentPassword ||
        !(await verifyPassword(currentPassword, account.password_hash)))
    ) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác.');
    }

    const avatarUrl = avatarFile
      ? await storeProfileAvatar(avatarFile)
      : account.avatar_url;
    const passwordHash = newPassword ? await hashPassword(newPassword) : null;
    try {
      const result = await this.getPool().query<{
        id: string;
        email: string;
        full_name: string;
        phone: string | null;
        nationality_code: string | null;
        avatar_url: string | null;
      }>(
        `UPDATE public.users
           SET full_name = $2, email = $3, phone = $4, nationality_code = $5,
               avatar_url = $6, password_hash = COALESCE($7, password_hash),
               updated_at = NOW()
           WHERE id = $1 AND is_active = TRUE
           RETURNING id, email, full_name, phone, nationality_code, avatar_url`,
        [
          userId,
          fullName,
          email,
          phone || null,
          nationalityCode,
          avatarUrl,
          passwordHash,
        ],
      );
      const updated = result.rows[0];
      if (!updated) {
        throw new BadRequestException(
          'Không tìm thấy tài khoản đang hoạt động.',
        );
      }
      return {
        id: updated.id,
        email: updated.email,
        fullName: updated.full_name,
        phone: updated.phone,
        nationalityCode: updated.nationality_code,
        avatarUrl: updated.avatar_url,
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '23505'
      ) {
        throw new ConflictException(
          'Email này đã được sử dụng bởi một tài khoản khác.',
        );
      }
      throw error;
    }
  }

  async logout(request: Request): Promise<void> {
    const token = this.getCookie(request);
    if (!token) return;
    await this.getPool().query(
      'DELETE FROM public.user_sessions WHERE token_hash = $1',
      [this.hashToken(token)],
    );
  }

  private getCookie(request: Request): string | null {
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return null;
    const cookie = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
    if (!cookie) return null;
    try {
      return decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1));
    } catch {
      return null;
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho cổng người dùng.',
      );
    }
    this.pool ??= new Pool({
      host: this.configService.get<string>('DB_HOST') || 'localhost',
      port: Number(this.configService.get<string>('DB_PORT')) || 5432,
      user: this.configService.get<string>('DB_USERNAME') || 'postgres',
      password,
      database: this.configService.get<string>('DB_DATABASE') || 'du_lich_na',
    });
    return this.pool;
  }

  static readonly cookieName = SESSION_COOKIE;
  static readonly sessionTtlMs = SESSION_TTL_MS;
  static readonly rememberedSessionTtlMs = REMEMBERED_SESSION_TTL_MS;
}
