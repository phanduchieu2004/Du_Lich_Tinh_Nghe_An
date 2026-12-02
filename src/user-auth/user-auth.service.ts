import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { Pool } from 'pg';
import { hashPassword, verifyPassword } from '../admin/password-hasher.js';

const SESSION_COOKIE = 'user_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const REMEMBERED_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  is_active: boolean;
  locked_until: Date | null;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
}

@Injectable()
export class UserAuthService implements OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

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
      `SELECT id, email, full_name, password_hash, is_active, locked_until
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
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    if (
      typeof fullNameInput !== 'string' ||
      typeof emailInput !== 'string' ||
      typeof passwordInput !== 'string'
    ) {
      throw new BadRequestException('Thông tin đăng ký không hợp lệ.');
    }

    const fullName = fullNameInput.trim();
    const email = emailInput.trim().toLowerCase();
    if (!fullName || fullName.length > 200) {
      throw new BadRequestException('Họ tên phải có từ 1 đến 200 ký tự.');
    }
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)
    ) {
      throw new BadRequestException('Email không hợp lệ.');
    }
    if (passwordInput.length < 8 || passwordInput.length > 128) {
      throw new BadRequestException('Mật khẩu phải có từ 8 đến 128 ký tự.');
    }

    const passwordHash = await hashPassword(passwordInput);
    let user: Pick<UserRecord, 'id' | 'email' | 'full_name'>;
    try {
      const result = await this.getPool().query<
        Pick<UserRecord, 'id' | 'email' | 'full_name'>
      >(
        `INSERT INTO public.users
           (full_name, email, password_hash, is_active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING id, email, full_name`,
        [fullName, email, passwordHash],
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
    user: Pick<UserRecord, 'id' | 'email' | 'full_name'>,
    rememberMe = false,
  ): Promise<{ token: string; user: AuthenticatedUser }> {
    const token = randomBytes(32).toString('base64url');
    const ttlMs = rememberMe
      ? REMEMBERED_SESSION_TTL_MS
      : SESSION_TTL_MS;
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
    }>(
      `SELECT account.id, account.email, account.full_name
       FROM public.user_sessions AS session
       JOIN public.users AS account ON account.id = session.user_id
       WHERE session.token_hash = $1
         AND session.expires_at > NOW()
         AND account.is_active = TRUE`,
      [this.hashToken(token)],
    );
    const user = result.rows[0];
    return user
      ? { id: user.id, email: user.email, fullName: user.full_name }
      : null;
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
