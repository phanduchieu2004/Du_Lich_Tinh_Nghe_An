import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, createHash } from 'node:crypto';
import type { Request } from 'express';
import { Pool } from 'pg';
import { hashPassword, verifyPassword } from './password-hasher.js';
import { UserAuthService } from '../user-auth/user-auth.service.js';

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

export interface AdminStatistics {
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
export class AdminAuthService implements OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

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
    if (
      !account ||
      !account.is_active ||
      isLocked ||
      !validPassword
    ) {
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

  async getAdminForRequest(request: Request): Promise<{ id: string; email: string } | null> {
    if (this.getCookie(request, UserAuthService.cookieName)) return null;
    const token = this.getCookie(request, SESSION_COOKIE);
    if (!token) return null;
    const result = await this.getPool().query<{ id: string; email: string }>(
      `SELECT account.id, account.email
       FROM public.admin_sessions AS session
       JOIN public.admin_accounts AS account ON account.id = session.admin_id
       WHERE session.token_hash = $1
         AND session.expires_at > NOW()
         AND account.is_active = TRUE`,
      [this.hashToken(token)],
    );
    return result.rows[0] ?? null;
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
      if (/password|token|secret|credential|private.?key|api.?key/i.test(column.columnName)) {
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
      if (!result.rows[0]) throw new BadRequestException('Không tìm thấy khu vực.');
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
    if (!result.rowCount) throw new BadRequestException('Không tìm thấy khu vực.');
    return { deleted: true };
  }

  async listUsers(): Promise<AdminUser[]> {
    const result = await this.getPool().query<AdminUser>(
      `SELECT user_account.id, user_account.full_name, user_account.email,
              user_account.phone, user_account.region_id,
              region.ten_tieng_viet AS region_name, user_account.is_active,
              user_account.created_at
       FROM public.users AS user_account
       LEFT JOIN public.thuc_the_diem_den AS region
         ON region.id = user_account.region_id
       ORDER BY user_account.created_at DESC, user_account.id DESC`,
    );
    return result.rows;
  }

  async getStatistics(): Promise<AdminStatistics> {
    const pool = this.getPool();
    const [
      locationResult,
      mediaResult,
      userResult,
      festivalResult,
      registrationsResult,
    ] = await Promise.all([
      pool.query<{ level: string; total: string; active: string }>(
        `SELECT cap_do AS level, COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE COALESCE(trang_thai, TRUE))::text AS active
         FROM public.thuc_the_diem_den
         WHERE cap_do IN ('zone', 'sub-zone', 'point')
         GROUP BY cap_do`,
      ),
      pool.query<{ type: string; total: string; active: string }>(
        `SELECT COALESCE(NULLIF(BTRIM(loai_media), ''), 'other') AS type,
                COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE COALESCE(trang_thai, TRUE))::text AS active
         FROM public.media
         GROUP BY 1`,
      ),
      pool.query<{ total: string; active: string }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE is_active)::text AS active
         FROM public.users`,
      ),
      pool.query<{ total: string; active: string }>(
        `SELECT COUNT(*)::text AS total,
                COUNT(*) FILTER (WHERE COALESCE(trang_thai, TRUE))::text AS active
         FROM public.vhttdl_le_hoi`,
      ),
      pool.query<{ month: string; total: string }>(
        `SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
                COUNT(*)::text AS total
         FROM public.users
         WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months'
           AND created_at < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
         GROUP BY 1
         ORDER BY 1`,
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
    const summarizeLevels = (levels: string[]) => {
      const matchingLevels = locations.filter((row) => levels.includes(row.level));
      return {
        total: matchingLevels.reduce((total, row) => total + row.total, 0),
        active: matchingLevels.reduce((total, row) => total + row.active, 0),
      };
    };

    return {
      summary: {
        locations: locations.reduce((total, row) => total + row.total, 0),
        activeLocations: locations.reduce((total, row) => total + row.active, 0),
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
    };
  }

  async createUser(input: unknown): Promise<AdminUser> {
    const values = await this.readUserInput(input, true);
    await this.ensureUserRegionValid(values[4]);
    try {
      const result = await this.getPool().query<AdminUser>(
        `INSERT INTO public.users
           (full_name, email, password_hash, phone, region_id, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, full_name, email, phone, region_id, is_active, created_at`,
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
             phone = $5, region_id = $6, is_active = $7, updated_at = NOW()
         WHERE id = $1
         RETURNING id, full_name, email, phone, region_id, is_active, created_at`,
        [id, ...values],
      );
      if (!result.rows[0]) throw new BadRequestException('Không tìm thấy người dùng.');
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
    if (!result.rowCount) throw new BadRequestException('Không tìm thấy người dùng.');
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
    const parentCode = this.readOptionalText(body.parentRegionId, 'Khu vực cha', 80);
    const level = this.readText(body.level, 'Cấp độ', 20);
    if (!['zone', 'sub-zone', 'point'].includes(level)) {
      throw new BadRequestException('Cấp độ khu vực không hợp lệ.');
    }
    const category = this.readText(body.category, 'Loại thực thể', 200);
    const categoryEn = this.readOptionalText(body.categoryEn, 'English category', 200);
    const name = this.readText(body.name, 'Tên khu vực', 500);
    const nameEn = this.readOptionalText(body.nameEn, 'English name', 500);
    const description = this.readOptionalText(body.description, 'Mô tả', 10000);
    const descriptionEn = this.readOptionalText(body.descriptionEn, 'English description', 10000);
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
      throw new BadRequestException('Không thể đặt khu vực con làm khu vực cha.');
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
      throw new BadRequestException('Khu vực không tồn tại hoặc đã ngừng hoạt động.');
    }
  }

  private async readUserInput(
    input: unknown,
    requirePassword: boolean,
  ): Promise<[string, string, string | null, string | null, number | null, boolean]> {
    const body = this.readObject(input);
    const fullName = this.readText(body.fullName, 'Họ tên', 200);
    const email = this.readText(body.email, 'Email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new BadRequestException('Email người dùng không hợp lệ.');
    }
    const phone = this.readOptionalText(body.phone, 'Số điện thoại', 40);
    const regionId = this.readOptionalId(body.regionId, 'Khu vực');
    const isActive = this.readBoolean(body.isActive, true);
    const password = body.password;
    if (requirePassword || password !== undefined && password !== '') {
      if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        throw new BadRequestException('Mật khẩu người dùng phải có từ 8 đến 128 ký tự.');
      }
      return [fullName, email, await hashPassword(password), phone, regionId, isActive];
    }
    return [fullName, email, null, phone, regionId, isActive];
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu gửi lên không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }

  private readText(value: unknown, label: string, maxLength: number): string {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return value.trim();
  }

  private readOptionalText(value: unknown, label: string, maxLength: number): string | null {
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
    const cookie = cookieHeader.split(';').map((part) => part.trim())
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
      throw new ServiceUnavailableException('Chưa cấu hình DB_PASSWORD cho cổng quản trị.');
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
