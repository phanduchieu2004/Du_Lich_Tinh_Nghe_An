import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, createHash } from 'node:crypto';
import type { Request } from 'express';
import { Pool } from 'pg';
import { hashPassword, verifyPassword } from './mat-khau-bo-bam.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { isNationalityCode } from '../user-auth/quoc-tich.js';
import { storeProfileAvatar } from '../user-auth/ho-so-anh-dai-dien.js';

const SESSION_COOKIE = 'admin_session';

interface AdminRecord {
  id: string;
  email: string;
  password_hash: string;
  is_active: boolean;
  locked_until: Date | null;
}

export interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  nationality_code: string | null;
  region_id: number | null;
  region_name?: string | null;
  is_active: boolean;
  created_at: Date;
}

export interface AdminRegion {
  id: number;
  code: string;
  name: string;
  parent_region_id: string | null;
  parent_region_name?: string | null;
  level: string;
  category: string;
  category_en: string | null;
  name_en: string | null;
  description: string | null;
  description_en: string | null;
  is_active: boolean;
}

export interface AdminEngagementEntity {
  id: string;
  name: string;
  active: boolean;
  imageUrl?: string | null;
  imageDestinationId?: string | null;
  level?: string;
  destinationCount?: number;
  likeCount: number;
  ratingCount: number;
  averageRating: number | null;
  commentCount: number;
  visitCount: number;
  uniqueVisitors: number;
  bestTime?: string | null;
  seasonDescription?: string | null;
  photoSpots?: string | null;
  seasonalActivities?: string | null;
  weatherNotes?: string | null;
}

export interface AdminAccountActivity {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  likeCount: number;
  ratingCount: number;
  commentCount: number;
  pinCount: number;
  visitCount: number;
  destinationsVisited: number;
  totalInteractions: number;
}

export type AdminStatisticsPeriod =
  'last-day' | 'last-week' | 'day' | 'week' | 'month' | 'year';
export type AdminStatisticsInteractionType =
  'like' | 'rating' | 'comment' | 'visit' | 'uniqueVisitors';

export interface AdminStatisticsInteraction {
  id: string;
  type: 'like' | 'rating' | 'comment' | 'visit';
  accountId: string;
  accountName: string | null;
  targetName: string;
  rating: number | null;
  content: string | null;
  occurredAt: string;
}

export interface AdminStatisticsInteractionsPage {
  period: AdminStatisticsPeriod;
  type: AdminStatisticsInteractionType;
  page: number;
  pageSize: number;
  total: number;
  rows: AdminStatisticsInteraction[];
}

export interface AdminStatisticsInteractionFilter {
  scope?: string;
  targetId?: string;
  includeDescendants?: string;
}

const STATISTICS_INTERACTION_PAGE_SIZE = 50;

export interface AdminStatistics {
  period: AdminStatisticsPeriod;
  summary: {
    locations: number;
    activeLocations: number;
    media: number;
    activeMedia: number;
    users: number;
    activeUsers: number;
  };
  overview: {
    areas: { total: number; active: number };
    destinations: { total: number; active: number };
    festivals: { total: number; active: number };
    users: { total: number; active: number };
  };
  locationLevels: Array<{ level: string; total: number; active: number }>;
  mediaTypes: Array<{ type: string; total: number; active: number }>;
  userRegistrations: Array<{ month: string; total: number }>;
  engagement: {
    totals: {
      likeCount: number;
      ratingCount: number;
      averageRating: number | null;
      commentCount: number;
      visitCount: number;
      uniqueVisitors: number;
      pinCount: number;
    };
    timeline: Array<{
      bucket: string;
      likeCount: number;
      ratingCount: number;
      commentCount: number;
      visitCount: number;
    }>;
    ratingsByScore: Array<{ rating: number; total: number }>;
    areas: AdminEngagementEntity[];
    destinations: AdminEngagementEntity[];
    festivals: AdminEngagementEntity[];
    seasons: AdminEngagementEntity[];
    accounts: AdminAccountActivity[];
  };
}

export interface AdminDatabaseColumn {
  columnName: string;
  dataType: string;
  isNullable: boolean;
}

export interface AdminDatabaseTablePage {
  schema: string;
  table: string;
  columns: AdminDatabaseColumn[];
  rows: Array<Record<string, unknown>>;
  total: number;
  page: number;
  pageSize: number;
}

@Injectable()
export class AdminAuthService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    if (!this.configService.get<string>('DB_PASSWORD')) return;
    await this.getPool().query(
      `ALTER TABLE public.admin_accounts
       ADD COLUMN IF NOT EXISTS display_name VARCHAR(200) NOT NULL DEFAULT '',
       ADD COLUMN IF NOT EXISTS avatar_url TEXT`,
    );
    await this.getPool().query(
      `UPDATE public.admin_accounts
       SET display_name = split_part(email, '@', 1)
       WHERE display_name = ''`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async login(
    emailInput: unknown,
    passwordInput: unknown,
  ): Promise<{ token: string; email: string } | null> {
    if (
      typeof emailInput !== 'string' ||
      typeof passwordInput !== 'string' ||
      passwordInput.length > 128
    ) {
      return null;
    }

    const email = emailInput.trim().toLowerCase();
    const result = await this.getPool().query<AdminRecord>(
      `SELECT id, email, password_hash, is_active, locked_until
       FROM public.admin_accounts
       WHERE email = $1`,
      [email],
    );
    const account = result.rows[0];
    const isLocked =
      account?.locked_until !== null &&
      account?.locked_until !== undefined &&
      new Date(account.locked_until).getTime() > Date.now();
    const validPassword = await verifyPassword(
      passwordInput,
      account?.password_hash,
    );
    if (!account || !account.is_active || isLocked || !validPassword) {
      if (account && account.is_active && !isLocked) {
        await this.getPool().query(
          `UPDATE public.admin_accounts
           SET failed_login_attempts = failed_login_attempts + 1,
               locked_until = CASE
                 WHEN failed_login_attempts + 1 >= 5
                   THEN NOW() + INTERVAL '15 minutes'
                 ELSE NULL
               END,
               updated_at = NOW()
           WHERE id = $1`,
          [account.id],
        );
      }
      return null;
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(token);
    await this.getPool().query(
      `UPDATE public.admin_accounts
       SET failed_login_attempts = 0, locked_until = NULL,
           last_login_at = NOW(), updated_at = NOW()
       WHERE id = $1`,
      [account.id],
    );
    await this.getPool().query(
      'DELETE FROM public.admin_sessions WHERE expires_at <= NOW()',
    );
    await this.getPool().query(
      `INSERT INTO public.admin_sessions (admin_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '8 hours')`,
      [account.id, tokenHash],
    );
    return { token, email: account.email };
  }

  async getAdminForRequest(request: Request): Promise<{
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
  } | null> {
    if (this.getCookie(request, UserAuthService.cookieName)) return null;
    const token = this.getCookie(request, SESSION_COOKIE);
    if (!token) return null;
    const result = await this.getPool().query<{
      id: string;
      email: string;
      display_name: string;
      avatar_url: string | null;
    }>(
      `SELECT account.id, account.email, account.display_name,
              account.avatar_url
       FROM public.admin_sessions AS session
       JOIN public.admin_accounts AS account ON account.id = session.admin_id
       WHERE session.token_hash = $1
         AND session.expires_at > NOW()
         AND account.is_active = TRUE`,
      [this.hashToken(token)],
    );
    const admin = result.rows[0];
    return admin
      ? {
          id: admin.id,
          email: admin.email,
          displayName: admin.display_name || admin.email.split('@')[0]!,
          avatarUrl: admin.avatar_url,
        }
      : null;
  }

  async updateOwnProfile(
    adminId: string,
    input: unknown,
    avatarFile?: { buffer: Buffer; mimetype: string; size: number },
  ): Promise<{
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
  }> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Thông tin tài khoản không hợp lệ.');
    }
    const values = input as Record<string, unknown>;
    if (
      typeof values.displayName !== 'string' ||
      typeof values.email !== 'string'
    ) {
      throw new BadRequestException('Vui lòng nhập tên hiển thị và email.');
    }
    const displayName = values.displayName.trim();
    const email = values.email.trim().toLowerCase();
    const newPassword =
      typeof values.newPassword === 'string' ? values.newPassword : '';
    const currentPassword =
      typeof values.currentPassword === 'string' ? values.currentPassword : '';
    if (!displayName || displayName.length > 200) {
      throw new BadRequestException('Tên hiển thị phải có từ 1 đến 200 ký tự.');
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new BadRequestException('Email không hợp lệ.');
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
       FROM public.admin_accounts
       WHERE id = $1 AND is_active = TRUE`,
      [adminId],
    );
    const account = current.rows[0];
    if (!account) {
      throw new BadRequestException('Không tìm thấy tài khoản quản trị.');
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
        display_name: string;
        avatar_url: string | null;
      }>(
        `UPDATE public.admin_accounts
         SET display_name = $2, email = $3, avatar_url = $4,
             password_hash = COALESCE($5, password_hash), updated_at = NOW()
         WHERE id = $1 AND is_active = TRUE
         RETURNING id, email, display_name, avatar_url`,
        [adminId, displayName, email, avatarUrl, passwordHash],
      );
      const updated = result.rows[0];
      if (!updated) {
        throw new BadRequestException('Không tìm thấy tài khoản quản trị.');
      }
      return {
        id: updated.id,
        email: updated.email,
        displayName: updated.display_name,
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
    const token = this.getCookie(request, SESSION_COOKIE);
    if (!token) return;
    await this.getPool().query(
      'DELETE FROM public.admin_sessions WHERE token_hash = $1',
      [this.hashToken(token)],
    );
  }

  async listRegions(): Promise<AdminRegion[]> {
    const result = await this.getPool().query<AdminRegion>(
      `SELECT area.id, area.ma_thuc_the AS code,
              area.ten_tieng_viet AS name, area.ma_cha AS parent_region_id,
              parent.ten_tieng_viet AS parent_region_name,
              area.cap_do AS level, area.loai_thuc_the AS category,
              area.loai_thuc_the_en AS category_en,
              area.ten_tieng_anh AS name_en,
              area.mo_ta_chung AS description,
              area.mo_ta_chung_en AS description_en,
              COALESCE(area.trang_thai, TRUE) AS is_active
       FROM public.thuc_the_diem_den AS area
       LEFT JOIN public.thuc_the_diem_den AS parent
         ON parent.ma_thuc_the = area.ma_cha
       WHERE area.cap_do IN ('zone', 'sub-zone', 'point')
       ORDER BY CASE area.cap_do
                  WHEN 'zone' THEN 0
                  WHEN 'sub-zone' THEN 1
                  ELSE 2
                END, area.ten_tieng_viet, area.id`,
    );
    return result.rows;
  }

  async listDatabaseTables(): Promise<{ schema: string; tables: string[] }> {
    const schema = 'public';
    const result = await this.getPool().query<{ tableName: string }>(
      `SELECT table_name AS "tableName"
       FROM information_schema.tables
       WHERE table_schema = $1 AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
      [schema],
    );
    return { schema, tables: result.rows.map(({ tableName }) => tableName) };
  }

  async getDatabaseTableRows(
    tableName: string,
    page: number,
  ): Promise<AdminDatabaseTablePage> {
    const schema = 'public';
    const pageSize = 25;
    if (
      typeof tableName !== 'string' ||
      !tableName.trim() ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > Math.floor(Number.MAX_SAFE_INTEGER / pageSize)
    ) {
      throw new BadRequestException('Bảng hoặc số trang không hợp lệ.');
    }

    const pool = this.getPool();
    const columnsResult = await pool.query<{
      columnName: string;
      dataType: string;
      isNullable: 'YES' | 'NO';
    }>(
      `SELECT column_name AS "columnName",
              data_type AS "dataType",
              is_nullable AS "isNullable"
       FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = $2
         AND EXISTS (
           SELECT 1
           FROM information_schema.tables AS listed_table
           WHERE listed_table.table_schema = $1
             AND listed_table.table_name = $2
             AND listed_table.table_type = 'BASE TABLE'
         )
       ORDER BY ordinal_position`,
      [schema, tableName],
    );
    const databaseColumns = columnsResult.rows;
    if (!databaseColumns.length) {
      throw new BadRequestException('Không tìm thấy bảng trong CSDL.');
    }

    const primaryKeyResult = await pool.query<{ columnName: string }>(
      `SELECT key_column.column_name AS "columnName"
       FROM information_schema.table_constraints AS constraint_info
       JOIN information_schema.key_column_usage AS key_column
         ON key_column.constraint_schema = constraint_info.constraint_schema
        AND key_column.constraint_name = constraint_info.constraint_name
        AND key_column.table_schema = constraint_info.table_schema
        AND key_column.table_name = constraint_info.table_name
       WHERE constraint_info.constraint_type = 'PRIMARY KEY'
         AND constraint_info.table_schema = $1
         AND constraint_info.table_name = $2
       ORDER BY key_column.ordinal_position`,
      [schema, tableName],
    );
    const totalResult = await pool.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total
       FROM ${this.quoteIdentifier(schema)}.${this.quoteIdentifier(tableName)}`,
    );

    const columns = databaseColumns.map((column) => ({
      columnName: column.columnName,
      dataType: column.dataType,
      isNullable: column.isNullable === 'YES',
    }));
    const selectColumns = columns.map((column) => {
      const identifier = this.quoteIdentifier(column.columnName);
      if (
        /password|token|secret|credential|private.?key|api.?key/i.test(
          column.columnName,
        )
      ) {
        return `CASE WHEN ${identifier} IS NULL THEN NULL ELSE '[Đã ẩn]'::text END AS ${identifier}`;
      }
      if (column.dataType === 'bytea') {
        return `CASE WHEN ${identifier} IS NULL THEN NULL ELSE '[Nội dung nhị phân]'::text END AS ${identifier}`;
      }
      return identifier;
    });
    const orderColumns = primaryKeyResult.rows.length
      ? primaryKeyResult.rows
          .map(({ columnName }) => this.quoteIdentifier(columnName))
          .join(', ')
      : 'ctid';
    const rowsResult = await pool.query<Record<string, unknown>>(
      `SELECT ${selectColumns.join(', ')}
       FROM ${this.quoteIdentifier(schema)}.${this.quoteIdentifier(tableName)}
       ORDER BY ${orderColumns}
       LIMIT $1 OFFSET $2`,
      [pageSize, (page - 1) * pageSize],
    );

    return {
      schema,
      table: tableName,
      columns,
      rows: rowsResult.rows,
      total: Number(totalResult.rows[0]?.total ?? 0),
      page,
      pageSize,
    };
  }

  async createRegion(input: unknown): Promise<AdminRegion> {
    const values = this.readRegionInput(input);
    await this.ensureRegionParentValid(values[1]);
    const duplicate = await this.getPool().query(
      'SELECT id FROM public.thuc_the_diem_den WHERE ma_thuc_the = $1',
      [values[0]],
    );
    if (duplicate.rows[0]) {
      throw new ConflictException('Mã khu vực đã tồn tại.');
    }
    try {
      const result = await this.getPool().query<AdminRegion>(
        `INSERT INTO public.thuc_the_diem_den
           (ma_thuc_the, ma_cha, cap_do, loai_thuc_the, loai_thuc_the_en,
              ten_tieng_viet, ten_tieng_anh, mo_ta_chung, mo_ta_chung_en, trang_thai,
              ngay_tao, ngay_cap_nhat)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
         RETURNING id, ma_thuc_the AS code, ten_tieng_viet AS name,
                   ma_cha AS parent_region_id, cap_do AS level,
                   loai_thuc_the AS category, loai_thuc_the_en AS category_en,
                   ten_tieng_anh AS name_en, mo_ta_chung AS description,
                   mo_ta_chung_en AS description_en,
                   COALESCE(trang_thai, TRUE) AS is_active`,
        values,
      );
      return result.rows[0]!;
    } catch (error) {
      this.throwForDuplicate(error, 'Mã khu vực đã tồn tại.');
      throw error;
    }
  }

  async updateRegion(id: number, input: unknown): Promise<AdminRegion> {
    const values = this.readRegionInput(input);
    await this.ensureRegionParentValid(values[1], id);
    const duplicate = await this.getPool().query(
      `SELECT id FROM public.thuc_the_diem_den
       WHERE ma_thuc_the = $1 AND id <> $2`,
      [values[0], id],
    );
    if (duplicate.rows[0]) {
      throw new ConflictException('Mã khu vực đã tồn tại.');
    }
    try {
      const result = await this.getPool().query<AdminRegion>(
        `UPDATE public.thuc_the_diem_den
         SET ma_thuc_the = $2, ma_cha = $3, cap_do = $4,
             loai_thuc_the = $5, loai_thuc_the_en = $6,
             ten_tieng_viet = $7, ten_tieng_anh = $8,
             mo_ta_chung = $9, mo_ta_chung_en = $10, trang_thai = $11,
             ngay_cap_nhat = NOW()
         WHERE id = $1 AND cap_do IN ('zone', 'sub-zone', 'point')
         RETURNING id, ma_thuc_the AS code, ten_tieng_viet AS name,
                   ma_cha AS parent_region_id, cap_do AS level,
                   loai_thuc_the AS category, loai_thuc_the_en AS category_en,
                   ten_tieng_anh AS name_en, mo_ta_chung AS description,
                   mo_ta_chung_en AS description_en,
                   COALESCE(trang_thai, TRUE) AS is_active`,
        [id, ...values],
      );
      if (!result.rows[0])
        throw new BadRequestException('Không tìm thấy khu vực.');
      return result.rows[0];
    } catch (error) {
      this.throwForDuplicate(error, 'Mã khu vực đã tồn tại.');
      throw error;
    }
  }

  async deleteRegion(id: number): Promise<{ deleted: true }> {
    const result = await this.getPool().query(
      `UPDATE public.thuc_the_diem_den
       SET trang_thai = FALSE
       WHERE id = $1 AND cap_do IN ('zone', 'sub-zone', 'point')`,
      [id],
    );
    if (!result.rowCount)
      throw new BadRequestException('Không tìm thấy khu vực.');
    return { deleted: true };
  }

  async listUsers(): Promise<AdminUser[]> {
    const result = await this.getPool().query<AdminUser>(
      `SELECT user_account.id, user_account.full_name, user_account.email,
              user_account.phone, user_account.nationality_code,
              user_account.region_id,
              region.ten_tieng_viet AS region_name, user_account.is_active,
              user_account.created_at
       FROM public.users AS user_account
       LEFT JOIN public.thuc_the_diem_den AS region
         ON region.id = user_account.region_id
       ORDER BY user_account.created_at DESC, user_account.id DESC`,
    );
    return result.rows;
  }

  async getStatistics(
    periodInput = 'month',
    regionId?: number,
  ): Promise<AdminStatistics> {
    const periods: AdminStatisticsPeriod[] = [
      'last-day',
      'last-week',
      'day',
      'week',
      'month',
      'year',
    ];
    const period = periods.find((value) => value === periodInput);
    if (!period) {
      throw new BadRequestException('Kỳ thống kê không hợp lệ.');
    }
    if (
      regionId !== undefined &&
      (!Number.isSafeInteger(regionId) || regionId < 1)
    ) {
      throw new BadRequestException('Khu vực thống kê không hợp lệ.');
    }

    const pool = this.getPool();
    const areaScopeCte = `WITH RECURSIVE area_scope(id, code, level, path) AS (
      SELECT id, ma_thuc_the, cap_do, ARRAY[id]
      FROM public.thuc_the_diem_den
      WHERE id = $1::integer
      UNION ALL
      SELECT child.id, child.ma_thuc_the, child.cap_do, parent.path || child.id
      FROM public.thuc_the_diem_den AS child
      JOIN area_scope AS parent ON child.ma_cha = parent.code
      WHERE child.cap_do IN ('zone', 'sub-zone', 'point')
        AND NOT child.id = ANY(parent.path)
    )`;
    const scopedRegionId = regionId ?? null;
    const [
      locationResult,
      mediaResult,
      userResult,
      festivalResult,
      registrationsResult,
      engagementResult,
    ] = await Promise.all([
      pool.query<{ level: string; total: string; active: string }>(
        `${areaScopeCte}
         SELECT cap_do AS level, COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE COALESCE(trang_thai, TRUE))::text AS active
         FROM public.thuc_the_diem_den
         WHERE cap_do IN ('zone', 'sub-zone', 'point')
           AND ($1::integer IS NULL OR id IN (SELECT id FROM area_scope))
         GROUP BY cap_do`,
        [scopedRegionId],
      ),
      pool.query<{ type: string; total: string; active: string }>(
        `${areaScopeCte}
         SELECT COALESCE(NULLIF(BTRIM(media.loai_media), ''), 'other') AS type,
                COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE COALESCE(media.trang_thai, TRUE))::text AS active
         FROM public.media AS media
         WHERE $1::integer IS NULL
            OR (
              media.doi_tuong_loai = 'thuc_the_diem_den'
              AND media.ma_thuc_the IN (
                SELECT id::text FROM area_scope
              )
            )
         GROUP BY 1`,
        [scopedRegionId],
      ),
      pool.query<{ total: string; active: string }>(
        `${areaScopeCte}
         SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE is_active)::text AS active
         FROM public.users
         WHERE $1::integer IS NULL
            OR region_id IN (SELECT id FROM area_scope)`,
        [scopedRegionId],
      ),
      pool.query<{ total: string; active: string }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE COALESCE(trang_thai, TRUE))::text AS active
         FROM public.vhttdl_le_hoi
         WHERE $1::integer IS NULL`,
        [scopedRegionId],
      ),
      pool.query<{ month: string; total: string }>(
        `${areaScopeCte}
         SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
                COUNT(*)::text AS total
         FROM public.users
         WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months'
           AND created_at < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
           AND ($1::integer IS NULL OR region_id IN (
             SELECT id FROM area_scope
           ))
         GROUP BY 1
         ORDER BY 1`,
        [scopedRegionId],
      ),
      pool.query<{ engagement: AdminStatistics['engagement'] }>(
        `WITH RECURSIVE
         area_scope(id, code, level, path) AS (
           SELECT id, ma_thuc_the, cap_do, ARRAY[id]
           FROM public.thuc_the_diem_den
           WHERE id = $2::integer
           UNION ALL
           SELECT child.id, child.ma_thuc_the, child.cap_do,
                  parent.path || child.id
           FROM public.thuc_the_diem_den AS child
           JOIN area_scope AS parent ON child.ma_cha = parent.code
           WHERE child.cap_do IN ('zone', 'sub-zone', 'point')
             AND NOT child.id = ANY(parent.path)
         ),
         period_window AS (
           SELECT
             $1::text AS period,
             CASE $1
               WHEN 'last-day' THEN CURRENT_TIMESTAMP - INTERVAL '1 day'
               WHEN 'last-week' THEN CURRENT_TIMESTAMP - INTERVAL '7 days'
               WHEN 'day' THEN DATE_TRUNC('day', CURRENT_TIMESTAMP) - INTERVAL '29 days'
               WHEN 'week' THEN DATE_TRUNC('week', CURRENT_TIMESTAMP) - INTERVAL '11 weeks'
               WHEN 'month' THEN DATE_TRUNC('month', CURRENT_TIMESTAMP) - INTERVAL '11 months'
               ELSE DATE_TRUNC('year', CURRENT_TIMESTAMP) - INTERVAL '4 years'
             END AS start_at,
             CURRENT_TIMESTAMP AS end_at,
             CASE $1
               WHEN 'last-day' THEN 'hour'
               WHEN 'last-week' THEN 'day'
               ELSE $1
             END AS bucket_period,
             CASE $1
               WHEN 'last-day' THEN INTERVAL '1 hour'
               WHEN 'last-week' THEN INTERVAL '1 day'
               WHEN 'day' THEN INTERVAL '1 day'
               WHEN 'week' THEN INTERVAL '1 week'
               WHEN 'month' THEN INTERVAL '1 month'
               ELSE INTERVAL '1 year'
             END AS bucket_step
         ),
         period_actions AS (
           SELECT action.*, action_time.occurred_at AS statistics_occurred_at
           FROM public.tuong_tac_diem_den AS action
           CROSS JOIN period_window AS period
           CROSS JOIN LATERAL (
             SELECT COALESCE(
               NULLIF(to_jsonb(action)->>'updated_at', '')::timestamptz,
               NULLIF(to_jsonb(action)->>'thoi_gian_cap_nhat', '')::timestamptz,
               NULLIF(to_jsonb(action)->>'created_at', '')::timestamptz,
               NULLIF(to_jsonb(action)->>'thoi_gian_tao', '')::timestamptz,
               NULLIF(to_jsonb(action)->>'ngay_tao', '')::timestamptz
             ) AS occurred_at
           ) AS action_time
           WHERE action_time.occurred_at >= period.start_at
             AND action_time.occurred_at < period.end_at
             AND (
               $2::integer IS NULL
               OR (
                 action.nguon_diem_den = 'database'
                 AND action.ma_diem_den IN (
                   SELECT id::text FROM area_scope
                 )
               )
             )
         ),
         period_comments AS (
           SELECT comment.*
           FROM public.binh_luan_diem_den AS comment
           CROSS JOIN period_window AS period
           WHERE comment.thoi_gian_tao >= period.start_at
             AND comment.thoi_gian_tao < period.end_at
             AND (
               $2::integer IS NULL
               OR (
                 comment.nguon_diem_den = 'database'
                 AND comment.ma_diem_den IN (
                   SELECT id::text FROM area_scope
                 )
               )
             )
         ),
         period_visits AS (
           SELECT visit.*
           FROM public.luot_tham_quan AS visit
           CROSS JOIN period_window AS period
           WHERE visit.thoi_gian_tham_quan >= period.start_at
             AND visit.thoi_gian_tham_quan < period.end_at
             AND (
               $2::integer IS NULL
               OR (
                 visit.nguon_diem_den = 'database'
                 AND visit.ma_diem_den IN (
                   SELECT id::text FROM area_scope
                 )
               )
             )
         ),
         period_buckets AS (
           SELECT generate_series(
             DATE_TRUNC(period.bucket_period, period.start_at),
             DATE_TRUNC(period.bucket_period, period.end_at),
             period.bucket_step
           ) AS bucket
           FROM period_window AS period
         ),
         timeline_events AS (
           SELECT
             action.statistics_occurred_at AS occurred_at,
             action.loai_tuong_tac AS event_type
           FROM period_actions AS action
           WHERE action.loai_tuong_tac IN ('like', 'rating')
           UNION ALL
           SELECT comment.thoi_gian_tao, 'comment'
           FROM period_comments AS comment
           UNION ALL
           SELECT visit.thoi_gian_tham_quan, 'visit'
           FROM period_visits AS visit
         ),
         timeline AS (
           SELECT
             bucket.bucket,
             COUNT(*) FILTER (WHERE event.event_type = 'like')::integer AS like_count,
             COUNT(*) FILTER (WHERE event.event_type = 'rating')::integer AS rating_count,
             COUNT(*) FILTER (WHERE event.event_type = 'comment')::integer AS comment_count,
             COUNT(*) FILTER (WHERE event.event_type = 'visit')::integer AS visit_count
           FROM period_buckets AS bucket
           CROSS JOIN period_window AS period
           LEFT JOIN timeline_events AS event
             ON event.occurred_at >= bucket.bucket
            AND event.occurred_at < bucket.bucket + period.bucket_step
           GROUP BY bucket.bucket
         ),
         action_stats AS (
           SELECT
             nguon_diem_den AS source,
             ma_diem_den AS id,
             COUNT(*) FILTER (WHERE loai_tuong_tac = 'like')::integer AS like_count,
             COUNT(*) FILTER (WHERE loai_tuong_tac = 'rating')::integer AS rating_count,
             COUNT(*) FILTER (WHERE loai_tuong_tac = 'pin')::integer AS pin_count,
             ROUND(
               (AVG(so_sao) FILTER (WHERE loai_tuong_tac = 'rating'))::numeric,
               2
             ) AS average_rating,
             COALESCE(
               SUM(so_sao) FILTER (WHERE loai_tuong_tac = 'rating'),
               0
             )::numeric AS rating_sum
           FROM period_actions
           GROUP BY nguon_diem_den, ma_diem_den
         ),
         comment_stats AS (
           SELECT nguon_diem_den AS source, ma_diem_den AS id,
                  COUNT(*)::integer AS comment_count
           FROM period_comments
           GROUP BY nguon_diem_den, ma_diem_den
         ),
         visit_stats AS (
           SELECT nguon_diem_den AS source, ma_diem_den AS id,
                  COUNT(*)::integer AS visit_count,
                  COUNT(DISTINCT nguoi_dung_id)::integer AS unique_visitors
           FROM period_visits
           GROUP BY nguon_diem_den, ma_diem_den
         ),
         destination_images AS (
           SELECT
             entity.id,
             COALESCE(
               cover.image_url,
               NULLIF(BTRIM(entity.logo), '')
             ) AS image_url
           FROM public.thuc_the_diem_den AS entity
           LEFT JOIN LATERAL (
             SELECT CASE WHEN media.anh_360 IS TRUE
               THEN '/api/public/panoramas/360/' || media.id::text || '/image'
               ELSE COALESCE(
                 NULLIF(BTRIM(media.thumbnail), ''),
                 NULLIF(BTRIM(media.duong_dan_file), '')
               )
             END AS image_url
             FROM public.media AS media
             WHERE media.ma_thuc_the = entity.id::text
               AND media.doi_tuong_loai = 'thuc_the_diem_den'
               AND media.loai_media = 'image'
               AND COALESCE(media.trang_thai, TRUE)
               AND COALESCE(media.tieu_de, '')
                     !~ '^\\[detail-section:[a-z0-9_-]+\\]'
               AND (
                 media.anh_360 IS TRUE
                 OR COALESCE(
                      NULLIF(BTRIM(media.thumbnail), ''),
                      NULLIF(BTRIM(media.duong_dan_file), '')
                    ) IS NOT NULL
               )
             ORDER BY media.thu_tu_hien_thi NULLS LAST, media.id
             LIMIT 1
           ) AS cover ON TRUE
         ),
         destination_rows AS (
           SELECT
             e.id::text AS id,
             e.ten_tieng_viet AS name,
             e.cap_do AS level,
             COALESCE(e.trang_thai, TRUE) AS active,
             image.image_url AS "imageUrl",
             e.id::text AS "imageDestinationId",
             NULLIF(BTRIM(e.thoi_diem_tham_quan_dep_nhat), '') AS "bestTime",
             NULLIF(BTRIM(e.mo_ta_thoi_diem_tham_quan), '') AS "seasonDescription",
             NULLIF(BTRIM(e.diem_chup_anh_dep), '') AS "photoSpots",
             NULLIF(BTRIM(e.hoat_dong_theo_mua), '') AS "seasonalActivities",
             NULLIF(BTRIM(e.luu_y_thoi_tiet), '') AS "weatherNotes",
             COALESCE(action.like_count, 0) AS "likeCount",
             COALESCE(action.rating_count, 0) AS "ratingCount",
             action.average_rating AS "averageRating",
             COALESCE(comment.comment_count, 0) AS "commentCount",
             COALESCE(visit.visit_count, 0) AS "visitCount",
             COALESCE(visit.unique_visitors, 0) AS "uniqueVisitors",
             COALESCE(action.rating_sum, 0)::numeric AS rating_sum
           FROM public.thuc_the_diem_den AS e
           LEFT JOIN destination_images AS image ON image.id = e.id
           LEFT JOIN action_stats AS action
             ON action.source = 'database' AND action.id = e.id::text
           LEFT JOIN comment_stats AS comment
             ON comment.source = 'database' AND comment.id = e.id::text
           LEFT JOIN visit_stats AS visit
             ON visit.source = 'database' AND visit.id = e.id::text
           WHERE e.cap_do = 'point'
             AND (
               $2::integer IS NULL
               OR e.id IN (SELECT id FROM area_scope)
             )
         ),
         festival_rows AS (
           SELECT
             concat('festival:', h.nguon_api, ':', h.id)::text AS id,
             h.ten_le_hoi::text AS name,
             concat(
               '/api/public/events/image?source=festivals&id=',
               h.id::text
             ) AS "imageUrl",
             COALESCE(h.trang_thai, TRUE) AS active,
             COALESCE(action.like_count, 0) AS "likeCount",
             COALESCE(action.rating_count, 0) AS "ratingCount",
             action.average_rating AS "averageRating",
             COALESCE(comment.comment_count, 0) AS "commentCount",
             COALESCE(visit.visit_count, 0) AS "visitCount",
             COALESCE(visit.unique_visitors, 0) AS "uniqueVisitors"
           FROM public.vhttdl_le_hoi AS h
           LEFT JOIN action_stats AS action
             ON action.source = 'festivals'
            AND action.id = concat('festival:', h.nguon_api, ':', h.id)
           LEFT JOIN comment_stats AS comment
             ON comment.source = 'festivals'
            AND comment.id = concat('festival:', h.nguon_api, ':', h.id)
           LEFT JOIN visit_stats AS visit
             ON visit.source = 'festivals'
            AND visit.id = concat('festival:', h.nguon_api, ':', h.id)
           WHERE $2::integer IS NULL
         ),
         area_tree(area_id, descendant_id, descendant_code, descendant_level, depth) AS (
           SELECT area.id, child.id, child.ma_thuc_the, child.cap_do, 1
           FROM public.thuc_the_diem_den AS area
           JOIN public.thuc_the_diem_den AS child
             ON child.ma_cha = area.ma_thuc_the
           WHERE area.cap_do IN ('zone', 'sub-zone')
             AND child.cap_do IN ('sub-zone', 'point')
           UNION ALL
           SELECT tree.area_id, child.id, child.ma_thuc_the, child.cap_do,
                  tree.depth + 1
           FROM area_tree AS tree
           JOIN public.thuc_the_diem_den AS child
             ON child.ma_cha = tree.descendant_code
           WHERE tree.depth < 3
             AND tree.descendant_level = 'sub-zone'
             AND child.cap_do = 'point'
         ),
         areas AS (
           SELECT
             entity.id,
             entity.ma_thuc_the AS code,
             entity.ten_tieng_viet AS name,
             entity.cap_do AS level,
             COALESCE(entity.trang_thai, TRUE) AS active,
             COALESCE(image.image_url, child_cover.image_url) AS image_url,
             CASE
               WHEN image.image_url IS NOT NULL THEN entity.id::text
               ELSE child_cover.destination_id::text
             END AS image_destination_id
           FROM public.thuc_the_diem_den AS entity
           LEFT JOIN destination_images AS image ON image.id = entity.id
           LEFT JOIN LATERAL (
             SELECT
               destination_image.image_url,
               tree.descendant_id AS destination_id
             FROM area_tree AS tree
             JOIN destination_images AS destination_image
               ON destination_image.id = tree.descendant_id
             WHERE tree.area_id = entity.id
               AND tree.descendant_level = 'point'
               AND destination_image.image_url IS NOT NULL
             ORDER BY tree.depth, tree.descendant_id
             LIMIT 1
           ) AS child_cover ON TRUE
           WHERE entity.cap_do IN ('zone', 'sub-zone')
             AND (
               $2::integer IS NULL
               OR entity.id IN (SELECT id FROM area_scope)
             )
         ),
         area_totals AS (
           SELECT
             tree.area_id,
             (COUNT(DISTINCT tree.descendant_id)
               FILTER (WHERE tree.descendant_level = 'point'))::integer
               AS destination_count,
             COALESCE(SUM(destination."likeCount"), 0)::integer AS like_count,
             COALESCE(SUM(destination."ratingCount"), 0)::integer AS rating_count,
             COALESCE(SUM(destination.rating_sum), 0)::numeric AS rating_sum,
             COALESCE(SUM(destination."commentCount"), 0)::integer AS comment_count,
             COALESCE(SUM(destination."visitCount"), 0)::integer AS visit_count
           FROM area_tree AS tree
           LEFT JOIN destination_rows AS destination
             ON destination.id = tree.descendant_id::text
           GROUP BY tree.area_id
         ),
         area_visitors AS (
           SELECT
             tree.area_id,
             COUNT(DISTINCT visit.nguoi_dung_id)::integer AS unique_visitors
           FROM area_tree AS tree
           JOIN period_visits AS visit
             ON visit.nguon_diem_den = 'database'
            AND visit.ma_diem_den = tree.descendant_id::text
           WHERE tree.descendant_level = 'point'
           GROUP BY tree.area_id
         ),
         account_actions AS (
           SELECT
             nguoi_dung_id AS user_id,
             COUNT(*) FILTER (WHERE loai_tuong_tac = 'like')::integer AS like_count,
             COUNT(*) FILTER (WHERE loai_tuong_tac = 'rating')::integer AS rating_count,
             COUNT(*) FILTER (WHERE loai_tuong_tac = 'pin')::integer AS pin_count
           FROM period_actions
           GROUP BY nguoi_dung_id
         ),
         account_comments AS (
           SELECT nguoi_dung_id AS user_id, COUNT(*)::integer AS comment_count
           FROM period_comments
           GROUP BY nguoi_dung_id
         ),
         account_visits AS (
           SELECT
             nguoi_dung_id AS user_id,
             COUNT(*)::integer AS visit_count,
             COUNT(DISTINCT (nguon_diem_den, ma_diem_den))::integer
               AS destinations_visited
           FROM period_visits
           GROUP BY nguoi_dung_id
         ),
         account_rows AS (
           SELECT
             account.id::text AS id,
             account.full_name AS name,
             account.is_active AS active,
             account.created_at AS "createdAt",
             COALESCE(action.like_count, 0) AS "likeCount",
             COALESCE(action.rating_count, 0) AS "ratingCount",
             COALESCE(comment.comment_count, 0) AS "commentCount",
             COALESCE(action.pin_count, 0) AS "pinCount",
             COALESCE(visit.visit_count, 0) AS "visitCount",
             COALESCE(visit.destinations_visited, 0) AS "destinationsVisited",
             COALESCE(action.like_count, 0) + COALESCE(action.rating_count, 0)
               + COALESCE(action.pin_count, 0) + COALESCE(comment.comment_count, 0)
               + COALESCE(visit.visit_count, 0) AS "totalInteractions"
           FROM public.users AS account
           LEFT JOIN account_actions AS action ON action.user_id = account.id
           LEFT JOIN account_comments AS comment ON comment.user_id = account.id
           LEFT JOIN account_visits AS visit ON visit.user_id = account.id
         )
         SELECT jsonb_build_object(
           'timeline', COALESCE((
             SELECT jsonb_agg(jsonb_build_object(
               'bucket', CASE period.period
                 WHEN 'last-day' THEN TO_CHAR(timeline.bucket, 'HH24:00')
                 WHEN 'last-week' THEN TO_CHAR(timeline.bucket, 'YYYY-MM-DD')
                 WHEN 'day' THEN TO_CHAR(timeline.bucket, 'YYYY-MM-DD')
                 WHEN 'week' THEN TO_CHAR(timeline.bucket, 'YYYY-MM-DD')
                 WHEN 'month' THEN TO_CHAR(timeline.bucket, 'YYYY-MM')
                 ELSE TO_CHAR(timeline.bucket, 'YYYY')
               END,
               'likeCount', timeline.like_count,
               'ratingCount', timeline.rating_count,
               'commentCount', timeline.comment_count,
               'visitCount', timeline.visit_count
             ) ORDER BY timeline.bucket)
             FROM timeline
             CROSS JOIN period_window AS period
           ), '[]'::jsonb),
           'totals', jsonb_build_object(
             'likeCount', (SELECT COUNT(*) FROM period_actions
                           WHERE loai_tuong_tac = 'like'),
             'ratingCount', (SELECT COUNT(*) FROM period_actions
                             WHERE loai_tuong_tac = 'rating'),
             'averageRating', (
               SELECT ROUND(AVG(so_sao)::numeric, 2)
               FROM period_actions
               WHERE loai_tuong_tac = 'rating'
             ),
             'commentCount', (SELECT COUNT(*) FROM period_comments),
             'visitCount', (SELECT COUNT(*) FROM period_visits),
             'uniqueVisitors', (
               SELECT COUNT(DISTINCT nguoi_dung_id) FROM period_visits
             ),
             'pinCount', (SELECT COUNT(*) FROM period_actions
                          WHERE loai_tuong_tac = 'pin')
           ),
           'ratingsByScore', COALESCE((
             SELECT jsonb_agg(jsonb_build_object('rating', rating, 'total', total)
                              ORDER BY rating)
             FROM (
               SELECT so_sao AS rating, COUNT(*)::integer AS total
               FROM period_actions
               WHERE loai_tuong_tac = 'rating'
               GROUP BY so_sao
             ) AS ratings
           ), '[]'::jsonb),
           'areas', COALESCE((
             SELECT jsonb_agg(jsonb_build_object(
               'id', area.id::text,
               'name', area.name,
               'active', area.active,
               'level', area.level,
               'imageUrl', area.image_url,
               'imageDestinationId', area.image_destination_id,
               'destinationCount', COALESCE(total.destination_count, 0),
               'likeCount', COALESCE(total.like_count, 0),
               'ratingCount', COALESCE(total.rating_count, 0),
               'averageRating', CASE WHEN COALESCE(total.rating_count, 0) = 0
                 THEN NULL ELSE ROUND(total.rating_sum / total.rating_count, 2) END,
               'commentCount', COALESCE(total.comment_count, 0),
               'visitCount', COALESCE(total.visit_count, 0),
               'uniqueVisitors', COALESCE(visitors.unique_visitors, 0)
             ) ORDER BY area.level, area.name)
             FROM areas AS area
             LEFT JOIN area_totals AS total ON total.area_id = area.id
             LEFT JOIN area_visitors AS visitors ON visitors.area_id = area.id
           ), '[]'::jsonb),
           'destinations', COALESCE((
             SELECT jsonb_agg(
               to_jsonb(destination) - 'rating_sum'
               ORDER BY destination."likeCount" DESC, destination.name
             )
             FROM destination_rows AS destination
           ), '[]'::jsonb),
           'festivals', COALESCE((
             SELECT jsonb_agg(to_jsonb(festival)
                             ORDER BY festival."likeCount" DESC, festival.name)
             FROM festival_rows AS festival
           ), '[]'::jsonb),
           'seasons', COALESCE((
             SELECT jsonb_agg(
               to_jsonb(destination) - 'rating_sum'
               ORDER BY destination."visitCount" DESC, destination.name
             )
             FROM destination_rows AS destination
             WHERE destination."bestTime" IS NOT NULL
                OR destination."seasonDescription" IS NOT NULL
                OR destination."photoSpots" IS NOT NULL
                OR destination."seasonalActivities" IS NOT NULL
                OR destination."weatherNotes" IS NOT NULL
           ), '[]'::jsonb),
           'accounts', COALESCE((
             SELECT jsonb_agg(to_jsonb(account)
                              ORDER BY account."totalInteractions" DESC,
                                       account."createdAt" DESC)
             FROM account_rows AS account
           ), '[]'::jsonb)
         ) AS engagement`,
        [period, scopedRegionId],
      ),
    ]);
    const locations = locationResult.rows.map((row) => ({
      level: row.level,
      total: Number(row.total),
      active: Number(row.active),
    }));
    const mediaTypes = mediaResult.rows.map((row) => ({
      type: row.type,
      total: Number(row.total),
      active: Number(row.active),
    }));
    const users = userResult.rows[0] ?? { total: '0', active: '0' };
    const festivals = festivalResult.rows[0] ?? { total: '0', active: '0' };
    const engagement = engagementResult.rows[0]?.engagement;
    if (!engagement) {
      throw new ServiceUnavailableException(
        'Không thể tổng hợp dữ liệu tương tác cho trang thống kê.',
      );
    }
    const summarizeLevels = (levels: string[]) => {
      const matchingLevels = locations.filter((row) =>
        levels.includes(row.level),
      );
      return {
        total: matchingLevels.reduce((total, row) => total + row.total, 0),
        active: matchingLevels.reduce((total, row) => total + row.active, 0),
      };
    };

    return {
      period,
      summary: {
        locations: locations.reduce((total, row) => total + row.total, 0),
        activeLocations: locations.reduce(
          (total, row) => total + row.active,
          0,
        ),
        media: mediaTypes.reduce((total, row) => total + row.total, 0),
        activeMedia: mediaTypes.reduce((total, row) => total + row.active, 0),
        users: Number(users.total),
        activeUsers: Number(users.active),
      },
      overview: {
        areas: summarizeLevels(['zone', 'sub-zone']),
        destinations: summarizeLevels(['point']),
        festivals: {
          total: Number(festivals.total),
          active: Number(festivals.active),
        },
        users: {
          total: Number(users.total),
          active: Number(users.active),
        },
      },
      locationLevels: locations,
      mediaTypes,
      userRegistrations: registrationsResult.rows.map((row) => ({
        month: row.month,
        total: Number(row.total),
      })),
      engagement,
    };
  }

  async getStatisticsInteractions(
    periodInput: string,
    typeInput: string,
    page: number,
    filter: AdminStatisticsInteractionFilter = {},
    regionId?: number,
  ): Promise<AdminStatisticsInteractionsPage> {
    const periods: AdminStatisticsPeriod[] = [
      'last-day',
      'last-week',
      'day',
      'week',
      'month',
      'year',
    ];
    const period = periods.find((value) => value === periodInput);
    if (!period) {
      throw new BadRequestException('Kỳ thống kê không hợp lệ.');
    }
    if (
      regionId !== undefined &&
      (!Number.isSafeInteger(regionId) || regionId < 1)
    ) {
      throw new BadRequestException('Khu vực thống kê không hợp lệ.');
    }

    const types: AdminStatisticsInteractionType[] = [
      'like',
      'rating',
      'comment',
      'visit',
      'uniqueVisitors',
    ];
    const type = types.find((value) => value === typeInput);
    if (!type) {
      throw new BadRequestException('Loại tương tác thống kê không hợp lệ.');
    }
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page >
        Math.floor(Number.MAX_SAFE_INTEGER / STATISTICS_INTERACTION_PAGE_SIZE)
    ) {
      throw new BadRequestException('Trang thống kê không hợp lệ.');
    }

    let scope: 'database' | 'festivals' | 'account' | null = null;
    let targetId: string | null = null;
    let includeDescendants = false;
    if (filter.scope !== undefined) {
      if (
        filter.scope !== 'database' &&
        filter.scope !== 'festivals' &&
        filter.scope !== 'account'
      ) {
        throw new BadRequestException('Phạm vi tương tác không hợp lệ.');
      }
      scope = filter.scope;
      targetId = filter.targetId?.trim() || null;
      if (!targetId || targetId.length > 255) {
        throw new BadRequestException('Đối tượng tương tác không hợp lệ.');
      }
      if (
        filter.includeDescendants !== undefined &&
        filter.includeDescendants !== 'true' &&
        filter.includeDescendants !== 'false'
      ) {
        throw new BadRequestException('Phạm vi khu vực không hợp lệ.');
      }
      includeDescendants = filter.includeDescendants === 'true';
      if (
        (scope === 'database' &&
          (!/^\d+$/u.test(targetId) ||
            !Number.isSafeInteger(Number(targetId)) ||
            Number(targetId) < 1)) ||
        (scope === 'festivals' && !targetId.startsWith('festival:')) ||
        (scope !== 'database' && includeDescendants)
      ) {
        throw new BadRequestException('Đối tượng tương tác không hợp lệ.');
      }
    } else if (
      filter.targetId !== undefined ||
      filter.includeDescendants !== undefined
    ) {
      throw new BadRequestException('Thiếu phạm vi tương tác.');
    }

    const eventCtes = `WITH RECURSIVE
      manager_area_scope(location_id, code, level, path) AS (
        SELECT id::text, ma_thuc_the, cap_do, ARRAY[id]
        FROM public.thuc_the_diem_den
        WHERE id = $6::integer
        UNION ALL
        SELECT child.id::text, child.ma_thuc_the, child.cap_do,
               parent.path || child.id
        FROM public.thuc_the_diem_den AS child
        JOIN manager_area_scope AS parent ON child.ma_cha = parent.code
        WHERE child.cap_do IN ('zone', 'sub-zone', 'point')
          AND NOT child.id = ANY(parent.path)
      ),
      period_window AS (
        SELECT
          $1::text AS period,
          CASE $1
            WHEN 'last-day' THEN CURRENT_TIMESTAMP - INTERVAL '1 day'
            WHEN 'last-week' THEN CURRENT_TIMESTAMP - INTERVAL '7 days'
            WHEN 'day' THEN DATE_TRUNC('day', CURRENT_TIMESTAMP) - INTERVAL '29 days'
            WHEN 'week' THEN DATE_TRUNC('week', CURRENT_TIMESTAMP) - INTERVAL '11 weeks'
            WHEN 'month' THEN DATE_TRUNC('month', CURRENT_TIMESTAMP) - INTERVAL '11 months'
            ELSE DATE_TRUNC('year', CURRENT_TIMESTAMP) - INTERVAL '4 years'
          END AS start_at,
          CURRENT_TIMESTAMP AS end_at
      ),
      interaction_events AS (
        SELECT
          COALESCE(
            to_jsonb(action)->>'id',
            CONCAT_WS(
              ':',
              action.nguoi_dung_id::text,
              action.nguon_diem_den,
              action.ma_diem_den,
              action.loai_tuong_tac,
              action_time.occurred_at::text
            )
          ) AS event_id,
          action.loai_tuong_tac AS event_type,
          action.nguoi_dung_id::text AS user_id,
          action.nguon_diem_den AS destination_source,
          action.ma_diem_den AS destination_id,
          action.so_sao::integer AS rating,
          NULL::text AS content,
          action_time.occurred_at
        FROM public.tuong_tac_diem_den AS action
        CROSS JOIN period_window AS period
        CROSS JOIN LATERAL (
          SELECT COALESCE(
            NULLIF(to_jsonb(action)->>'updated_at', '')::timestamptz,
            NULLIF(to_jsonb(action)->>'thoi_gian_cap_nhat', '')::timestamptz,
            NULLIF(to_jsonb(action)->>'created_at', '')::timestamptz,
            NULLIF(to_jsonb(action)->>'thoi_gian_tao', '')::timestamptz,
            NULLIF(to_jsonb(action)->>'ngay_tao', '')::timestamptz
          ) AS occurred_at
        ) AS action_time
        WHERE action.loai_tuong_tac = $2
          AND action_time.occurred_at >= period.start_at
          AND action_time.occurred_at < period.end_at
        UNION ALL
        SELECT
          comment.ma_binh_luan::text,
          'comment',
          comment.nguoi_dung_id::text,
          comment.nguon_diem_den,
          comment.ma_diem_den,
          NULL::integer,
          comment.noi_dung,
          comment.thoi_gian_tao
        FROM public.binh_luan_diem_den AS comment
        CROSS JOIN period_window AS period
        WHERE $2 = 'comment'
          AND comment.thoi_gian_tao >= period.start_at
          AND comment.thoi_gian_tao < period.end_at
        UNION ALL
        SELECT
          CONCAT_WS(
            ':',
            visit.nguoi_dung_id::text,
            visit.nguon_diem_den,
            visit.ma_diem_den,
            visit.thoi_gian_tham_quan::text
          ),
          'visit',
          visit.nguoi_dung_id::text,
          visit.nguon_diem_den,
          visit.ma_diem_den,
          NULL::integer,
          NULL::text,
          visit.thoi_gian_tham_quan
        FROM public.luot_tham_quan AS visit
        CROSS JOIN period_window AS period
        WHERE $2 IN ('visit', 'uniqueVisitors')
          AND visit.thoi_gian_tham_quan >= period.start_at
          AND visit.thoi_gian_tham_quan < period.end_at
          AND ($2 <> 'uniqueVisitors' OR visit.nguoi_dung_id IS NOT NULL)
      ),
      location_scope(location_id, code, level) AS (
        SELECT entity.id::text, entity.ma_thuc_the, entity.cap_do
        FROM public.thuc_the_diem_den AS entity
        WHERE $3::text = 'database'
          AND entity.id::text = $4::text
        UNION ALL
        SELECT child.id::text, child.ma_thuc_the, child.cap_do
        FROM public.thuc_the_diem_den AS child
        JOIN location_scope AS parent ON child.ma_cha = parent.code
        WHERE $5::boolean
          AND parent.level IN ('zone', 'sub-zone')
          AND child.cap_do IN ('sub-zone', 'point')
      ),
      scoped_events AS (
        SELECT event.*
        FROM interaction_events AS event
        WHERE (
            $6::integer IS NULL
            OR (
              event.destination_source = 'database'
              AND event.destination_id IN (
                SELECT location_id FROM manager_area_scope
              )
            )
          )
          AND (
            $3::text IS NULL
            OR (
              $3::text = 'database'
              AND event.destination_source = 'database'
              AND event.destination_id IN (
                SELECT location_id FROM location_scope
              )
            )
            OR (
              $3::text = 'festivals'
              AND event.destination_source = 'festivals'
              AND event.destination_id = $4::text
            )
            OR ($3::text = 'account' AND event.user_id = $4::text)
          )
      ),
      filtered_events AS (
        SELECT *
        FROM (
          SELECT DISTINCT ON (event.user_id) event.*
          FROM scoped_events AS event
          WHERE $2 = 'uniqueVisitors'
          ORDER BY event.user_id, event.occurred_at DESC, event.event_id DESC
        ) AS unique_visitors
        UNION ALL
        SELECT event.*
        FROM scoped_events AS event
        WHERE $2 <> 'uniqueVisitors'
      )`;
    const offset = (page - 1) * STATISTICS_INTERACTION_PAGE_SIZE;
    const result = await this.getPool().query<{
      id: string;
      type: 'like' | 'rating' | 'comment' | 'visit';
      accountId: string;
      accountName: string | null;
      targetName: string;
      rating: number | null;
      content: string | null;
      occurredAt: Date | string;
      total: string;
    }>(
      `${eventCtes}
       SELECT
         event.event_id AS id,
         event.event_type AS type,
         event.user_id AS "accountId",
         account.full_name AS "accountName",
         COALESCE(
           NULLIF(BTRIM(destination.ten_tieng_viet), ''),
           NULLIF(BTRIM(festival.ten_le_hoi::text), ''),
           event.destination_id,
           'Không rõ điểm đến'
         ) AS "targetName",
         event.rating,
         event.content,
         event.occurred_at AS "occurredAt",
         COUNT(*) OVER()::text AS total
       FROM filtered_events AS event
       LEFT JOIN public.users AS account
         ON account.id::text = event.user_id
       LEFT JOIN public.thuc_the_diem_den AS destination
         ON event.destination_source = 'database'
        AND destination.id::text = event.destination_id
       LEFT JOIN public.vhttdl_le_hoi AS festival
         ON event.destination_source = 'festivals'
        AND CONCAT('festival:', festival.nguon_api, ':', festival.id) =
            event.destination_id
       ORDER BY event.occurred_at DESC, event.event_id DESC
       LIMIT $7 OFFSET $8`,
      [
        period,
        type,
        scope,
        targetId,
        includeDescendants,
        regionId ?? null,
        STATISTICS_INTERACTION_PAGE_SIZE,
        offset,
      ],
    );
    let total = Number(result.rows[0]?.total ?? 0);
    if (result.rows.length === 0 && page > 1) {
      const countResult = await this.getPool().query<{ total: string }>(
        `${eventCtes} SELECT COUNT(*)::text AS total FROM filtered_events`,
        [period, type, scope, targetId, includeDescendants, regionId ?? null],
      );
      total = Number(countResult.rows[0]?.total ?? 0);
    }

    return {
      period,
      type,
      page,
      pageSize: STATISTICS_INTERACTION_PAGE_SIZE,
      total,
      rows: result.rows.map((row) => ({
        id: row.id,
        type: row.type,
        accountId: row.accountId,
        accountName: row.accountName,
        targetName: row.targetName,
        rating: row.rating === null ? null : Number(row.rating),
        content: row.content,
        occurredAt:
          row.occurredAt instanceof Date
            ? row.occurredAt.toISOString()
            : String(row.occurredAt),
      })),
    };
  }

  async createUser(input: unknown): Promise<AdminUser> {
    const values = await this.readUserInput(input, true);
    await this.ensureUserRegionValid(values[4]);
    try {
      const result = await this.getPool().query<AdminUser>(
        `INSERT INTO public.users
           (full_name, email, password_hash, phone, region_id, is_active,
            nationality_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, full_name, email, phone, nationality_code, region_id,
                   is_active, created_at`,
        values,
      );
      return result.rows[0]!;
    } catch (error) {
      this.throwForDuplicate(error, 'Email người dùng đã được sử dụng.');
      throw error;
    }
  }

  async updateUser(id: number, input: unknown): Promise<AdminUser> {
    const values = await this.readUserInput(input, false);
    await this.ensureUserRegionValid(values[4], id);
    try {
      const result = await this.getPool().query<AdminUser>(
        `UPDATE public.users
         SET full_name = $2, email = $3, password_hash = COALESCE($4, password_hash),
             phone = $5, region_id = $6, is_active = $7,
             nationality_code = $8, updated_at = NOW()
         WHERE id = $1
         RETURNING id, full_name, email, phone, nationality_code, region_id,
                   is_active, created_at`,
        [id, ...values],
      );
      if (!result.rows[0])
        throw new BadRequestException('Không tìm thấy người dùng.');
      return result.rows[0];
    } catch (error) {
      this.throwForDuplicate(error, 'Email người dùng đã được sử dụng.');
      throw error;
    }
  }

  async deleteUser(id: number): Promise<{ deleted: true }> {
    const result = await this.getPool().query(
      'DELETE FROM public.users WHERE id = $1',
      [id],
    );
    if (!result.rowCount)
      throw new BadRequestException('Không tìm thấy người dùng.');
    return { deleted: true };
  }

  private readRegionInput(
    input: unknown,
  ): [
    string,
    string | null,
    string,
    string,
    string | null,
    string,
    string | null,
    string | null,
    string | null,
    boolean,
  ] {
    const body = this.readObject(input);
    const code = this.readText(body.code, 'Mã khu vực', 80);
    const parentCode = this.readOptionalText(
      body.parentRegionId,
      'Khu vực cha',
      80,
    );
    const level = this.readText(body.level, 'Cấp độ', 20);
    if (!['zone', 'sub-zone', 'point'].includes(level)) {
      throw new BadRequestException('Cấp độ khu vực không hợp lệ.');
    }
    const category = this.readText(body.category, 'Loại thực thể', 200);
    const categoryEn = this.readOptionalText(
      body.categoryEn,
      'English category',
      200,
    );
    const name = this.readText(body.name, 'Tên khu vực', 500);
    const nameEn = this.readOptionalText(body.nameEn, 'English name', 500);
    const description = this.readOptionalText(body.description, 'Mô tả', 10000);
    const descriptionEn = this.readOptionalText(
      body.descriptionEn,
      'English description',
      10000,
    );
    const isActive = this.readBoolean(body.isActive, true);
    return [
      code,
      parentCode,
      level,
      category,
      categoryEn,
      name,
      nameEn,
      description,
      descriptionEn,
      isActive,
    ];
  }

  private async ensureRegionParentValid(
    parentCode: string | null,
    regionId?: number,
  ): Promise<void> {
    if (parentCode === null) return;
    const parent = await this.getPool().query<{ id: string }>(
      `SELECT id FROM public.thuc_the_diem_den
       WHERE ma_thuc_the = $1 AND cap_do IN ('zone', 'sub-zone', 'point')
         AND COALESCE(trang_thai, TRUE)`,
      [parentCode],
    );
    if (!parent.rows[0]) {
      if (regionId !== undefined) {
        const currentParent = await this.getPool().query(
          `SELECT id FROM public.thuc_the_diem_den
           WHERE id = $1 AND ma_cha = $2`,
          [regionId, parentCode],
        );
        if (currentParent.rows[0]) return;
      }
      throw new BadRequestException('Không tìm thấy khu vực cha.');
    }
    if (regionId === undefined) return;
    const descendants = await this.getPool().query<{ id: string }>(
      `WITH RECURSIVE descendants(id, code) AS (
         SELECT id, ma_thuc_the FROM public.thuc_the_diem_den
         WHERE id = $1 AND cap_do IN ('zone', 'sub-zone', 'point')
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM public.thuc_the_diem_den AS child
         JOIN descendants ON child.ma_cha = descendants.code
       )
       SELECT id FROM descendants WHERE code = $2 LIMIT 1`,
      [regionId, parentCode],
    );
    if (descendants.rows[0]) {
      throw new BadRequestException(
        'Không thể đặt khu vực con làm khu vực cha.',
      );
    }
  }

  private async ensureUserRegionValid(
    regionId: number | null,
    userId?: number,
  ): Promise<void> {
    if (regionId === null) return;
    const result = await this.getPool().query(
      `SELECT id FROM public.thuc_the_diem_den
       WHERE id = $1
         AND cap_do IN ('zone', 'sub-zone', 'point')
         AND COALESCE(trang_thai, TRUE)`,
      [regionId],
    );
    if (!result.rows[0]) {
      if (userId !== undefined) {
        const currentRegion = await this.getPool().query(
          'SELECT id FROM public.users WHERE id = $1 AND region_id = $2',
          [userId, regionId],
        );
        if (currentRegion.rows[0]) return;
      }
      throw new BadRequestException(
        'Khu vực không tồn tại hoặc đã ngừng hoạt động.',
      );
    }
  }

  private async readUserInput(
    input: unknown,
    requirePassword: boolean,
  ): Promise<
    [
      string,
      string,
      string | null,
      string | null,
      number | null,
      boolean,
      string | null,
    ]
  > {
    const body = this.readObject(input);
    const fullName = this.readText(body.fullName, 'Họ tên', 200);
    const email = this.readText(body.email, 'Email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new BadRequestException('Email người dùng không hợp lệ.');
    }
    const phone = this.readOptionalText(body.phone, 'Số điện thoại', 40);
    const regionId = this.readOptionalId(body.regionId, 'Khu vực');
    const isActive = this.readBoolean(body.isActive, true);
    const nationalityCode = this.readNationalityCode(
      body.nationalityCode,
      requirePassword,
    );
    const password = body.password;
    if (requirePassword || (password !== undefined && password !== '')) {
      if (
        typeof password !== 'string' ||
        password.length < 8 ||
        password.length > 128
      ) {
        throw new BadRequestException(
          'Mật khẩu người dùng phải có từ 8 đến 128 ký tự.',
        );
      }
      return [
        fullName,
        email,
        await hashPassword(password),
        phone,
        regionId,
        isActive,
        nationalityCode,
      ];
    }
    return [fullName, email, null, phone, regionId, isActive, nationalityCode];
  }

  private readNationalityCode(
    value: unknown,
    required: boolean,
  ): string | null {
    if (value === undefined || value === null || value === '') {
      if (required) throw new BadRequestException('Quốc tịch là bắt buộc.');
      return null;
    }
    if (!isNationalityCode(value)) {
      throw new BadRequestException('Quốc tịch không hợp lệ.');
    }
    return value;
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu gửi lên không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }

  private readText(value: unknown, label: string, maxLength: number): string {
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      value.trim().length > maxLength
    ) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return value.trim();
  }

  private readOptionalText(
    value: unknown,
    label: string,
    maxLength: number,
  ): string | null {
    if (value === undefined || value === null || value === '') return null;
    return this.readText(value, label, maxLength);
  }

  private readOptionalId(value: unknown, label: string): number | null {
    if (value === undefined || value === null || value === '') return null;
    const id = typeof value === 'number' ? value : Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return id;
  }

  private readBoolean(value: unknown, defaultValue: boolean): boolean {
    if (value === undefined) return defaultValue;
    if (typeof value !== 'boolean') {
      throw new BadRequestException('Trạng thái không hợp lệ.');
    }
    return value;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }

  private getCookie(request: Request, name: string): string | null {
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return null;
    const cookie = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`));
    if (!cookie) return null;
    try {
      return decodeURIComponent(cookie.slice(name.length + 1));
    } catch {
      return null;
    }
  }

  private throwForDuplicate(error: unknown, message: string): void {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new ConflictException(message);
    }
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho cổng quản trị.',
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
  static readonly sessionTtlMs = 8 * 60 * 60 * 1000;
}
