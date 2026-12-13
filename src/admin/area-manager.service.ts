import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { Pool } from 'pg';
import { hashPassword, verifyPassword } from './password-hasher.js';
import { AdminAuthService } from './admin-auth.service.js';
import { UserAuthService } from '../user-auth/user-auth.service.js';
import type { SiteLanguage } from '../ngon-ngu/ngon-ngu.service.js';

const SESSION_COOKIE = 'area_manager_session';
type LocalizedAreaField = 'name' | 'category' | 'description';

function localizedAreaField(
  alias: string,
  field: LocalizedAreaField,
  language: SiteLanguage,
): string {
  const fields = {
    name: {
      vi: 'ten_tieng_viet',
      en: 'ten_tieng_anh',
      lo: 'ten_tieng_lao',
    },
    category: {
      vi: 'loai_thuc_the',
      en: 'loai_thuc_the_en',
      lo: 'loai_thuc_the_lo',
    },
    description: {
      vi: 'mo_ta_chung',
      en: 'mo_ta_chung_en',
      lo: 'mo_ta_chung_lo',
    },
  } satisfies Record<LocalizedAreaField, Record<SiteLanguage, string>>;
  const baseColumn = fields[field].vi;
  const localizedColumn = fields[field][language];
  if (language === 'vi') return `${alias}.${baseColumn}`;
  if (language === 'en') {
    return `COALESCE(NULLIF(${alias}.${localizedColumn}, ''), ${alias}.${baseColumn})`;
  }
  const laoColumns =
    field === 'name'
      ? ['ten_tieng_lao', 'ten_tieng_viet_lo', 'ten_tieng_viet_lao']
      : [localizedColumn, localizedColumn.replace(/_lo$/u, '_lao')];
  const localizedValues = laoColumns.map(
    (column) => `NULLIF(to_jsonb(${alias})->>'${column}', '')`,
  );
  return `COALESCE(${localizedValues.join(', ')}, ${alias}.${baseColumn})`;
}

export const AREA_MANAGER_PERMISSION_KEYS = [
  'areas',
  'places',
  'content',
  'artifacts',
  'amenities',
  'figures',
  'media',
] as const;

export type AreaManagerPermission =
  (typeof AREA_MANAGER_PERMISSION_KEYS)[number];
export type AreaManagerPosition = 'region_manager' | 'deputy' | 'specialist';

const PLACE_PERMISSION_KEYS: AreaManagerPermission[] = [
  'places',
  'content',
  'artifacts',
  'amenities',
  'figures',
  'media',
];

export interface AreaManager {
  id: number;
  email: string;
  displayName?: string;
  regionId: number;
  regionName: string;
  regionCode: string;
  isActive: boolean;
  position: AreaManagerPosition;
  parentManagerId: number | null;
  permissions: AreaManagerPermission[];
}

interface ManagerRecord {
  id: number;
  email: string;
  password_hash: string;
  region_id: number;
  is_active: boolean;
  position: AreaManagerPosition;
  parent_manager_id: number | null;
  permissions: AreaManagerPermission[];
  failed_login_attempts: number;
  locked_until: Date | null;
}

export interface PageResult<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

const ACCOUNT_PAGE_SIZE = 10;

@Injectable()
export class AreaManagerService implements OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async listManagers(pageInput = '1'): Promise<PageResult<AreaManager>> {
    const page = this.readPage(pageInput);
    const offset = (page - 1) * ACCOUNT_PAGE_SIZE;
    const [count, result] = await Promise.all([
      this.getPool().query<{ total: string }>(
        'SELECT COUNT(*)::text AS total FROM public.area_manager_accounts',
      ),
      this.getPool().query<AreaManager>(
        `SELECT manager.id, manager.email,
              manager.display_name AS "displayName",
              manager.region_id AS "regionId",
              region.ten_tieng_viet AS "regionName",
              region.ma_thuc_the AS "regionCode",
              manager.is_active AS "isActive",
              manager.position,
              manager.parent_manager_id AS "parentManagerId",
              manager.permissions
       FROM public.area_manager_accounts AS manager
       JOIN public.thuc_the_diem_den AS region
         ON region.id = manager.region_id
       ORDER BY region.ten_tieng_viet, manager.email
       LIMIT $1 OFFSET $2`,
        [ACCOUNT_PAGE_SIZE, offset],
      ),
    ]);
    return {
      rows: result.rows,
      total: Number(count.rows[0]?.total ?? 0),
      page,
      pageSize: ACCOUNT_PAGE_SIZE,
    };
  }

  async createManager(input: unknown): Promise<AreaManager> {
    const body = this.readObject(input);
    const email = this.readEmail(body.email);
    const password = this.readPassword(body.password);
    const displayName = this.readDisplayName(body.displayName);
    const regionId = this.readId(body.regionId);
    const region = await this.getPool().query(
      `SELECT id FROM public.thuc_the_diem_den
       WHERE id = $1 AND cap_do IN ('zone', 'sub-zone', 'point')
         AND COALESCE(trang_thai, TRUE)`,
      [regionId],
    );
    if (!region.rows[0]) {
      throw new BadRequestException(
        'Khu vực không tồn tại hoặc đã ngừng hoạt động.',
      );
    }

    const passwordHash = await hashPassword(password);
    try {
      const result = await this.getPool().query<AreaManager>(
        `INSERT INTO public.area_manager_accounts
           (email, display_name, password_hash, region_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, display_name AS "displayName",
                   region_id AS "regionId",
                   TRUE AS "isActive", position, parent_manager_id AS "parentManagerId",
                   permissions`,
        [email, displayName, passwordHash, regionId],
      );
      const manager = result.rows[0];
      if (!manager) throw new Error('Không tạo được tài khoản cán bộ khu vực.');
      const details = await this.getPool().query<{
        regionName: string;
        regionCode: string;
      }>(
        `SELECT ten_tieng_viet AS "regionName",
                ma_thuc_the AS "regionCode"
         FROM public.thuc_the_diem_den WHERE id = $1`,
        [regionId],
      );
      return { ...manager, ...details.rows[0] };
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException('Email cán bộ khu vực đã được sử dụng.');
      }
      throw error;
    }
  }

  async listSubordinates(
    request: Request,
    pageInput = '1',
  ): Promise<PageResult<AreaManager>> {
    const manager = await this.requireAccountManagement(request);
    const page = this.readPage(pageInput);
    const offset = (page - 1) * ACCOUNT_PAGE_SIZE;
    const [count, result] = await Promise.all([
      this.getPool().query<{ total: string }>(
        `SELECT COUNT(*)::text AS total
         FROM public.area_manager_accounts
         WHERE parent_manager_id = $1 AND region_id = $2`,
        [manager.id, manager.regionId],
      ),
      this.getPool().query<AreaManager>(
        `SELECT id, email, display_name AS "displayName",
                region_id AS "regionId",
                position, parent_manager_id AS "parentManagerId",
                permissions, is_active AS "isActive",
                $2::text AS "regionName", $3::text AS "regionCode"
         FROM public.area_manager_accounts
         WHERE parent_manager_id = $1 AND region_id = $4
         ORDER BY position, email
         LIMIT $5 OFFSET $6`,
        [
          manager.id,
          manager.regionName,
          manager.regionCode,
          manager.regionId,
          ACCOUNT_PAGE_SIZE,
          offset,
        ],
      ),
    ]);
    return {
      rows: result.rows,
      total: Number(count.rows[0]?.total ?? 0),
      page,
      pageSize: ACCOUNT_PAGE_SIZE,
    };
  }

  async createSubordinate(
    request: Request,
    input: unknown,
  ): Promise<AreaManager> {
    const manager = await this.requireAccountManagement(request);
    const body = this.readObject(input);
    const email = this.readEmail(body.email);
    const password = this.readPassword(body.password);
    const position = body.position;
    if (position !== 'deputy' && position !== 'specialist') {
      throw new BadRequestException('Chức vụ cấp dưới không hợp lệ.');
    }
    const permissions = this.readPermissions(body.permissions);
    if (
      permissions.some(
        (permission) => !manager.permissions.includes(permission),
      )
    ) {
      throw new ForbiddenException(
        'Không thể giao quyền vượt quá quyền quản lý khu vực của bạn.',
      );
    }
    const displayName = this.readDisplayName(body.displayName);

    const passwordHash = await hashPassword(password);
    try {
      const result = await this.getPool().query<AreaManager>(
        `INSERT INTO public.area_manager_accounts
           (email, display_name, password_hash, region_id, position, parent_manager_id, permissions)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, email, display_name AS "displayName",
                   region_id AS "regionId", position,
                   parent_manager_id AS "parentManagerId", permissions,
                   TRUE AS "isActive"`,
        [
          email,
          displayName,
          passwordHash,
          manager.regionId,
          position,
          manager.id,
          permissions,
        ],
      );
      const account = result.rows[0];
      if (!account) throw new Error('Không tạo được tài khoản cấp dưới.');
      return {
        ...account,
        regionName: manager.regionName,
        regionCode: manager.regionCode,
      };
    } catch (error) {
      if (this.isDuplicate(error)) {
        throw new ConflictException('Email cán bộ khu vực đã được sử dụng.');
      }
      throw error;
    }
  }

  async deactivateSubordinate(
    request: Request,
    subordinateId: number,
  ): Promise<{ deactivated: true }> {
    const manager = await this.requireAccountManagement(request);
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `UPDATE public.area_manager_accounts
         SET is_active = FALSE, updated_at = NOW()
         WHERE id = $1 AND parent_manager_id = $2 AND region_id = $3`,
        [subordinateId, manager.id, manager.regionId],
      );
      if (!result.rowCount) {
        throw new NotFoundException('Không tìm thấy tài khoản cấp dưới.');
      }
      await client.query(
        'DELETE FROM public.area_manager_sessions WHERE manager_id = $1',
        [subordinateId],
      );
      await client.query('COMMIT');
      return { deactivated: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async deactivateManager(id: number): Promise<{ deactivated: true }> {
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `UPDATE public.area_manager_accounts
         SET is_active = FALSE, updated_at = NOW()
         WHERE id = $1 OR parent_manager_id = $1`,
        [id],
      );
      if (!result.rowCount) {
        throw new NotFoundException('Không tìm thấy tài khoản cán bộ khu vực.');
      }
      await client.query(
        `DELETE FROM public.area_manager_sessions
         WHERE manager_id = $1 OR manager_id IN (
           SELECT id FROM public.area_manager_accounts WHERE parent_manager_id = $1
         )`,
        [id],
      );
      await client.query('COMMIT');
      return { deactivated: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateManagerDisplayName(
    id: number,
    input: unknown,
  ): Promise<{ id: number; displayName: string }> {
    const displayName = this.readDisplayName(input);
    const result = await this.getPool().query<{
      id: number;
      displayName: string;
    }>(
      `UPDATE public.area_manager_accounts
       SET display_name = $2, updated_at = NOW()
       WHERE id = $1
       RETURNING id, display_name AS "displayName"`,
      [id, displayName],
    );
    const updated = result.rows[0];
    if (!updated) {
      throw new NotFoundException('Không tìm thấy tài khoản cán bộ khu vực.');
    }
    return updated;
  }

  async login(
    emailInput: unknown,
    passwordInput: unknown,
  ): Promise<{ token: string } | null> {
    if (
      typeof emailInput !== 'string' ||
      typeof passwordInput !== 'string' ||
      passwordInput.length > 128
    ) {
      return null;
    }
    const email = emailInput.trim().toLowerCase();
    const result = await this.getPool().query<ManagerRecord>(
      `SELECT id, email, password_hash, region_id, is_active,
              failed_login_attempts, locked_until
       FROM public.area_manager_accounts WHERE email = $1`,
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
      if (account?.is_active && !isLocked) {
        await this.getPool().query(
          `UPDATE public.area_manager_accounts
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

    const region = await this.getPool().query(
      `SELECT id FROM public.thuc_the_diem_den
       WHERE id = $1 AND COALESCE(trang_thai, TRUE)`,
      [account.region_id],
    );
    if (!region.rows[0]) return null;

    const token = randomBytes(32).toString('base64url');
    await this.getPool().query(
      `UPDATE public.area_manager_accounts
       SET failed_login_attempts = 0, locked_until = NULL, updated_at = NOW()
       WHERE id = $1`,
      [account.id],
    );
    await this.getPool().query(
      'DELETE FROM public.area_manager_sessions WHERE expires_at <= NOW()',
    );
    await this.getPool().query(
      `INSERT INTO public.area_manager_sessions
         (manager_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '8 hours')`,
      [account.id, this.hashToken(token)],
    );
    return { token };
  }

  async getManagerForRequest(
    request: Request,
    language: SiteLanguage = 'vi',
  ): Promise<AreaManager | null> {
    if (
      this.getCookie(request, AdminAuthService.cookieName) ||
      this.getCookie(request, UserAuthService.cookieName)
    ) {
      return null;
    }
    const token = this.getCookie(request, SESSION_COOKIE);
    if (!token) return null;
    const result = await this.getPool().query<AreaManager>(
      `SELECT manager.id, manager.email,
              manager.display_name AS "displayName",
              manager.region_id AS "regionId",
              ${localizedAreaField('region', 'name', language)} AS "regionName",
              region.ma_thuc_the AS "regionCode",
              manager.is_active AS "isActive",
              manager.position,
              manager.parent_manager_id AS "parentManagerId",
              manager.permissions
       FROM public.area_manager_sessions AS session
       JOIN public.area_manager_accounts AS manager
         ON manager.id = session.manager_id
       JOIN public.thuc_the_diem_den AS region
         ON region.id = manager.region_id
       WHERE session.token_hash = $1 AND session.expires_at > NOW()
         AND manager.is_active = TRUE
         AND (
           manager.parent_manager_id IS NULL
           OR EXISTS (
             SELECT 1 FROM public.area_manager_accounts AS parent
             WHERE parent.id = manager.parent_manager_id
               AND parent.is_active = TRUE
           )
         )
         AND COALESCE(region.trang_thai, TRUE) = TRUE`,
      [this.hashToken(token)],
    );
    return result.rows[0] ?? null;
  }

  async logout(request: Request): Promise<void> {
    const token = this.getCookie(request, SESSION_COOKIE);
    if (!token) return;
    await this.getPool().query(
      'DELETE FROM public.area_manager_sessions WHERE token_hash = $1',
      [this.hashToken(token)],
    );
  }

  async listAreas(request: Request, language: SiteLanguage = 'vi') {
    const manager = await this.requireAnyPermission(request, [
      'areas',
      ...PLACE_PERMISSION_KEYS,
    ]);
    const result = await this.getPool().query(
      `WITH RECURSIVE area_tree(id, code, parent_code, level, category,
                                category_en, name, name_en, description,
                                description_en, is_active, depth, path) AS (
         SELECT area.id, area.ma_thuc_the, area.ma_cha, area.cap_do,
                ${localizedAreaField('area', 'category', language)},
                area.loai_thuc_the_en,
                ${localizedAreaField('area', 'name', language)},
                area.ten_tieng_anh,
                ${localizedAreaField('area', 'description', language)},
                area.mo_ta_chung_en, COALESCE(area.trang_thai, TRUE), 0,
                ARRAY[area.id]
         FROM public.thuc_the_diem_den AS area
         WHERE area.id = $1
         UNION ALL
         SELECT child.id, child.ma_thuc_the, child.ma_cha, child.cap_do,
                ${localizedAreaField('child', 'category', language)},
                child.loai_thuc_the_en,
                ${localizedAreaField('child', 'name', language)},
                child.ten_tieng_anh,
                ${localizedAreaField('child', 'description', language)},
                child.mo_ta_chung_en, COALESCE(child.trang_thai, TRUE),
                parent.depth + 1, parent.path || child.id
         FROM public.thuc_the_diem_den AS child
         JOIN area_tree AS parent ON child.ma_cha = parent.code
         WHERE child.cap_do IN ('zone', 'sub-zone', 'point')
           AND NOT child.id = ANY(parent.path)
       )
       SELECT area_tree.id, code, parent_code AS "parentCode", level,
              category, category_en AS "categoryEn", name,
              name_en AS "nameEn",
              ${localizedAreaField('parent_region', 'name', language)} AS "parentName",
              description,
              description_en AS "descriptionEn",
              is_active AS "isActive", depth
       FROM area_tree
       LEFT JOIN public.thuc_the_diem_den AS parent_region
         ON parent_region.ma_thuc_the = area_tree.parent_code
       ORDER BY area_tree.depth, area_tree.name, area_tree.id`,
      [manager.regionId],
    );
    return result.rows;
  }

  async listPlaces(
    request: Request,
    searchInput = '',
    pageInput = '1',
    areaIdInput?: string,
    language: SiteLanguage = 'vi',
  ) {
    const manager = await this.requireAnyPermission(
      request,
      PLACE_PERMISSION_KEYS,
    );
    const areaId =
      areaIdInput === undefined || areaIdInput === ''
        ? manager.regionId
        : this.readId(areaIdInput);
    if (areaId !== manager.regionId) {
      await this.requireAreaAccess(request, areaId);
    }
    const search = searchInput.trim();
    const page = Number(pageInput);
    const pageSize = 50;
    if (
      search.length > 200 ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > Math.floor(Number.MAX_SAFE_INTEGER / pageSize)
    ) {
      throw new BadRequestException('Bộ lọc hoặc số trang không hợp lệ.');
    }
    const values: unknown[] = [manager.regionId, areaId];
    let searchCondition = '';
    if (search) {
      values.push(`%${search}%`);
      const searchPlaceholder = values.length;
      searchCondition =
        `AND (${localizedAreaField('place', 'name', language)} ILIKE $${searchPlaceholder} ` +
        `OR place.ma_thuc_the ILIKE $${searchPlaceholder} ` +
        `OR ${localizedAreaField('place', 'category', language)} ILIKE $${searchPlaceholder})`;
    }
    const offsetPlaceholder = values.length + 2;
    const result = await this.getPool().query(
      `WITH RECURSIVE manager_area_tree(id, code) AS (
         SELECT id, ma_thuc_the FROM public.thuc_the_diem_den WHERE id = $1
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM public.thuc_the_diem_den AS child
         JOIN manager_area_tree AS parent ON child.ma_cha = parent.code
         WHERE child.cap_do IN ('zone', 'sub-zone', 'point')
       ),
       selected_area_tree(id, code) AS (
         SELECT id, code
         FROM manager_area_tree
         WHERE id = $2
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM public.thuc_the_diem_den AS child
         JOIN selected_area_tree AS parent ON child.ma_cha = parent.code
         WHERE child.cap_do IN ('zone', 'sub-zone', 'point')
       )
       SELECT place.id, place.ma_thuc_the AS code,
              ${localizedAreaField('place', 'name', language)} AS name,
              ${localizedAreaField('place', 'category', language)} AS category,
              place.cap_do AS level,
              place.cap_xep_hang AS rank,
              place.dia_chi_hien_hanh AS address,
              COALESCE(place.trang_thai, TRUE) AS "isActive",
              place.ma_cha AS "parentCode",
              ${localizedAreaField('area', 'name', language)} AS "areaName",
              COUNT(*) OVER()::text AS total
       FROM public.thuc_the_diem_den AS place
       LEFT JOIN public.thuc_the_diem_den AS area
         ON area.ma_thuc_the = place.ma_cha
       WHERE place.ma_cha IN (SELECT code FROM selected_area_tree)
         AND place.cap_do NOT IN ('zone', 'sub-zone', 'point')
         ${searchCondition}
       ORDER BY ${localizedAreaField('place', 'name', language)}, place.id
       LIMIT $${values.length + 1} OFFSET $${offsetPlaceholder}`,
      [...values, pageSize, (page - 1) * pageSize],
    );
    const total = Number(result.rows[0]?.total ?? 0);
    const rows = result.rows.map(({ total: _total, ...row }) => row);
    return { rows, total, page, pageSize };
  }

  async requirePlaceAccess(
    request: Request,
    placeId: number,
  ): Promise<AreaManager> {
    const manager = await this.requireAnyPermission(
      request,
      ['areas', ...PLACE_PERMISSION_KEYS],
    );
    const result = await this.getPool().query(
      `WITH RECURSIVE area_tree(id, code) AS (
         SELECT id, ma_thuc_the FROM public.thuc_the_diem_den
         WHERE id = $1 AND cap_do IN ('zone', 'sub-zone', 'point')
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM public.thuc_the_diem_den AS child
         JOIN area_tree AS parent ON child.ma_cha = parent.code
       )
       SELECT place.id
       FROM public.thuc_the_diem_den AS place
       WHERE place.id = $2
         AND (
           place.id IN (SELECT id FROM area_tree)
           OR (
             place.cap_do NOT IN ('zone', 'sub-zone', 'point')
             AND place.ma_cha IN (SELECT code FROM area_tree)
           )
         )`,
      [manager.regionId, placeId],
    );
    if (!result.rows[0]) {
      throw new NotFoundException(
        'Không tìm thấy điểm đến trong khu vực được giao.',
      );
    }
    return manager;
  }

  async requireAreaAccess(request: Request, areaId: number): Promise<void> {
    const manager = await this.requireAnyPermission(request, [
      'areas',
      ...PLACE_PERMISSION_KEYS,
    ]);
    const result = await this.getPool().query(
      `WITH RECURSIVE area_tree(id, code) AS (
         SELECT id, ma_thuc_the FROM public.thuc_the_diem_den
         WHERE id = $1 AND cap_do IN ('zone', 'sub-zone', 'point')
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM public.thuc_the_diem_den AS child
         JOIN area_tree AS parent ON child.ma_cha = parent.code
       )
       SELECT id FROM area_tree WHERE id = $2`,
      [manager.regionId, areaId],
    );
    if (!result.rows[0]) {
      throw new NotFoundException(
        'Không tìm thấy khu vực trong phạm vi được giao.',
      );
    }
  }

  async requireManager(request: Request): Promise<AreaManager> {
    const manager = await this.getManagerForRequest(request);
    if (!manager) throw new UnauthorizedException('Vui lòng đăng nhập lại.');
    return manager;
  }

  async requireAnyPermission(
    request: Request,
    permissions: AreaManagerPermission[],
  ): Promise<AreaManager> {
    const manager = await this.requireManager(request);
    if (
      !permissions.some((permission) =>
        manager.permissions.includes(permission),
      )
    ) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền cho chức năng này.',
      );
    }
    return manager;
  }

  private async requireAccountManagement(
    request: Request,
  ): Promise<AreaManager> {
    const manager = await this.requireManager(request);
    if (manager.position !== 'region_manager') {
      throw new ForbiddenException(
        'Chỉ Trưởng khu vực được quản lý tài khoản cấp dưới.',
      );
    }
    return manager;
  }

  private readPermissions(input: unknown): AreaManagerPermission[] {
    if (
      !Array.isArray(input) ||
      input.some(
        (permission) =>
          typeof permission !== 'string' ||
          !AREA_MANAGER_PERMISSION_KEYS.includes(
            permission as AreaManagerPermission,
          ),
      )
    ) {
      throw new BadRequestException('Danh sách quyền quản lý không hợp lệ.');
    }
    if (input.length === 0) {
      throw new BadRequestException('Hãy chọn ít nhất một quyền quản lý.');
    }
    return [...new Set(input)] as AreaManagerPermission[];
  }

  private readPage(input: string): number {
    const page = Number(input);
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > Math.floor(Number.MAX_SAFE_INTEGER / ACCOUNT_PAGE_SIZE)
    ) {
      throw new BadRequestException('Số trang không hợp lệ.');
    }
    return page;
  }

  private readEmail(input: unknown): string {
    if (
      typeof input !== 'string' ||
      input.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(input.trim())
    ) {
      throw new BadRequestException('Email cán bộ khu vực không hợp lệ.');
    }
    return input.trim().toLowerCase();
  }

  private readDisplayName(input: unknown): string {
    if (
      typeof input !== 'string' ||
      !input.trim() ||
      input.trim().length > 200
    ) {
      throw new BadRequestException('Họ tên cán bộ không hợp lệ.');
    }
    return input.trim();
  }

  private readPassword(input: unknown): string {
    if (typeof input !== 'string' || input.length < 8 || input.length > 128) {
      throw new BadRequestException('Mật khẩu phải có từ 8 đến 128 ký tự.');
    }
    return input;
  }

  private readId(input: unknown): number {
    const id = typeof input === 'number' ? input : Number(input);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã khu vực không hợp lệ.');
    }
    return id;
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }

  private getCookie(request: Request, name: string): string | undefined {
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return undefined;
    for (const cookie of cookieHeader.split(';')) {
      const separator = cookie.indexOf('=');
      if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
      try {
        return decodeURIComponent(cookie.slice(separator + 1).trim());
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private isDuplicate(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho cổng quản lý khu vực.',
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
}
