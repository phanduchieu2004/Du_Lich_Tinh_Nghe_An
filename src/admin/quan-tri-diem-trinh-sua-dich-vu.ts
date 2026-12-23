import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type PoolClient } from 'pg';
import { getEditorFieldLabel } from './trinh-sua-truong-nhan.js';

type DatabaseRow = Record<string, unknown>;

interface EditorColumn {
  columnName: string;
  dataType: string;
  udtName: string;
  isNullable: 'YES' | 'NO';
  characterMaximumLength: number | null;
  isIdentity: 'YES' | 'NO';
  isGenerated: string;
  isPrimaryKey: boolean;
}

export interface EditorField {
  name: string;
  label: string;
  dataType: string;
  nullable: boolean;
  editable: boolean;
  value: unknown;
}

export interface EditorRecord {
  tableName: string;
  title: string;
  key: Record<string, unknown>;
  fields: EditorField[];
}

export interface EditorGroup {
  title: string;
  records: EditorRecord[];
}

interface EditorUpdate {
  tableName: string;
  key: Record<string, unknown>;
  values: Record<string, unknown>;
}

export interface EditorExpectedUpdate {
  tableName: string;
  key: Record<string, unknown>;
  values: Record<string, unknown>;
}

const EDITOR_TABLES = [
  'thuc_the_diem_den',
  'noi_dung_chi_tiet',
  'hien_vat',
  'tien_ich',
  'chi_tiet_tien_ich',
  'danh_nhan',
  'chi_tiet_danh_nhan',
  'media',
] as const;

const GROUPS: Array<{
  tableName: (typeof EDITOR_TABLES)[number];
  title: string;
}> = [
  { tableName: 'thuc_the_diem_den', title: 'Thông tin địa điểm' },
  { tableName: 'noi_dung_chi_tiet', title: 'Nội dung chi tiết' },
  { tableName: 'hien_vat', title: 'Hiện vật' },
  { tableName: 'tien_ich', title: 'Tiện ích' },
  { tableName: 'chi_tiet_tien_ich', title: 'Chi tiết tiện ích' },
  { tableName: 'danh_nhan', title: 'Danh nhân' },
  { tableName: 'chi_tiet_danh_nhan', title: 'Chi tiết danh nhân' },
  { tableName: 'media', title: 'Ảnh, âm thanh và video' },
];

const READ_ONLY_COLUMNS = new Set([
  'created_at',
  'updated_at',
  'ngay_tao',
  'ngay_cap_nhat',
  'ma_thuc_the',
  'ma_cha',
  'ma_muc',
  'loai_thuc_the',
  'doi_tuong_loai',
  'ma_hien_vat',
  'ma_tien_ich',
  'ma_danh_nhan',
]);

@Injectable()
export class AdminPlaceEditorService implements OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async getEditor(placeId: number): Promise<{ groups: EditorGroup[] }> {
    const rootResult = await this.getPool().query<DatabaseRow>(
      `SELECT * FROM ${this.qualifiedTable('thuc_the_diem_den')} WHERE id = $1`,
      [placeId],
    );
    const root = rootResult.rows[0];
    if (!root) throw new NotFoundException('Không tìm thấy địa điểm.');

    const tree = await this.getPool().query<{ id: string; code: string }>(
      `WITH RECURSIVE destination_tree(id, ma_thuc_the) AS (
         SELECT id, ma_thuc_the
         FROM ${this.qualifiedTable('thuc_the_diem_den')}
         WHERE id = $1
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM ${this.qualifiedTable('thuc_the_diem_den')} AS child
         JOIN destination_tree AS parent ON child.ma_cha = parent.ma_thuc_the
       )
       SELECT id::text AS id, ma_thuc_the AS code
       FROM destination_tree`,
      [placeId],
    );
    const areaCodes = tree.rows.map((row) => row.code);

    const [content, artifacts, amenities, figures] = await Promise.all([
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('noi_dung_chi_tiet')}
         WHERE loai_thuc_the = 'thuc_the_diem_den' AND ma_thuc_the = $1`,
        [root.ma_thuc_the],
      ),
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('hien_vat')}
         WHERE ma_thuc_the = ANY($1::text[])`,
        [areaCodes],
      ),
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('tien_ich')}
         WHERE ma_thuc_the = ANY($1::text[])`,
        [areaCodes],
      ),
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('danh_nhan')}
         WHERE ma_thuc_the = ANY($1::text[])`,
        [areaCodes],
      ),
    ]);

    const amenityCodes = amenities.rows.map((row) => String(row.ma_tien_ich));
    const figureCodes = figures.rows.map((row) => String(row.ma_danh_nhan));
    const artifactIds = artifacts.rows.map((row) => String(row.id));
    const amenityNames = new Map(
      amenities.rows.flatMap((row) =>
        typeof row.ma_tien_ich === 'string' &&
        typeof row.ten_tien_ich === 'string'
          ? [[row.ma_tien_ich, row.ten_tien_ich] as const]
          : [],
      ),
    );
    const [amenityDetails, figureDetails, media] = await Promise.all([
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('chi_tiet_tien_ich')}
         WHERE ma_tien_ich = ANY($1::text[])`,
        [amenityCodes],
      ),
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('chi_tiet_danh_nhan')}
         WHERE ma_danh_nhan = ANY($1::text[])`,
        [figureCodes],
      ),
      this.getPool().query<DatabaseRow>(
        `SELECT * FROM ${this.qualifiedTable('media')}
         WHERE (doi_tuong_loai = 'thuc_the_diem_den' AND ma_thuc_the = ANY($1::text[]))
            OR (doi_tuong_loai = 'hien_vat' AND ma_thuc_the = ANY($2::text[]))
            OR (doi_tuong_loai = 'tien_ich' AND ma_thuc_the = ANY($3::text[]))
            OR (doi_tuong_loai = 'danh_nhan' AND ma_thuc_the = ANY($4::text[]))
         ORDER BY id DESC`,
        [
          [String(root.id), String(root.ma_thuc_the)],
          artifactIds,
          amenityCodes,
          figureCodes,
        ],
      ),
    ]);

    const rowsByTable: Record<string, DatabaseRow[]> = {
      thuc_the_diem_den: [root],
      noi_dung_chi_tiet: content.rows,
      hien_vat: artifacts.rows,
      tien_ich: amenities.rows,
      chi_tiet_tien_ich: amenityDetails.rows.map((row) => ({
        ...row,
        _ten_tien_ich:
          typeof row.ma_tien_ich === 'string'
            ? amenityNames.get(row.ma_tien_ich)
            : undefined,
      })),
      danh_nhan: figures.rows,
      chi_tiet_danh_nhan: figureDetails.rows,
      media: media.rows,
    };
    const groups = await Promise.all(
      GROUPS.map(async ({ tableName, title }) => ({
        title,
        records: await this.toEditorRecords(
          tableName,
          rowsByTable[tableName] ?? [],
        ),
      })),
    );
    return { groups: groups.filter((group) => group.records.length > 0) };
  }

  async updateEditor(
    placeId: number,
    input: unknown,
  ): Promise<{ groups: EditorGroup[] }> {
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      await this.updateEditorInTransaction(client, placeId, input);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return this.getEditor(placeId);
  }

  async updateEditorInTransaction(
    client: PoolClient,
    placeId: number,
    input: unknown,
    expectedUpdates?: EditorExpectedUpdate[],
  ): Promise<void> {
    const updates = this.readUpdates(input);
    const editor = await this.getEditor(placeId);
    const allowedRecords = new Map<string, EditorRecord>();
    for (const group of editor.groups) {
      for (const record of group.records) {
        allowedRecords.set(
          this.recordKey(record.tableName, record.key),
          record,
        );
      }
    }

    const prepared = await Promise.all(
      updates.map(async (update) => {
        const record = allowedRecords.get(
          this.recordKey(update.tableName, update.key),
        );
        if (!record) {
          throw new BadRequestException(
            'Bản ghi không thuộc địa điểm đang được chỉnh sửa.',
          );
        }
        const columns = await this.getColumns(update.tableName);
        const values = this.readEditableValues(update.values, columns);
        if (Object.keys(values).length === 0) {
          throw new BadRequestException('Hãy thay đổi ít nhất một trường.');
        }
        const expected = expectedUpdates?.find(
          (item) =>
            item.tableName === update.tableName &&
            this.recordKey(item.tableName, item.key) ===
              this.recordKey(update.tableName, update.key),
        );
        if (expectedUpdates && !expected) {
          throw new BadRequestException(
            'Thiếu dữ liệu gốc để đối chiếu đề xuất.',
          );
        }
        const expectedValues = expected
          ? this.readEditableValues(expected.values, columns)
          : {};
        return { update, columns, values, expectedValues };
      }),
    );

    for (const { update, columns, values, expectedValues } of prepared) {
      const primaryKey = columns.filter((column) => column.isPrimaryKey);
      const entries = Object.entries(values);
      const assignments = entries.map(
        ([name], index) => `${this.quoteIdentifier(name)} = $${index + 1}`,
      );
      const keyValues = primaryKey.map(
        (column) => update.key[column.columnName],
      );
      const keyCondition = primaryKey
        .map(
          (column, index) =>
            `${this.quoteIdentifier(column.columnName)} = $${entries.length + index + 1}`,
        )
        .join(' AND ');
      const expectedEntries = Object.entries(expectedValues);
      const expectedCondition = expectedEntries
        .map(
          ([name], index) =>
            `${this.quoteIdentifier(name)} IS NOT DISTINCT FROM $${entries.length + keyValues.length + index + 1}`,
        )
        .join(' AND ');
      const result = await client.query(
        `UPDATE ${this.qualifiedTable(update.tableName)}
         SET ${assignments.join(', ')}
         WHERE ${keyCondition}${expectedCondition ? ` AND ${expectedCondition}` : ''}`,
        [
          ...entries.map(([, value]) => value),
          ...keyValues,
          ...expectedEntries.map(([, value]) => value),
        ],
      );
      if (!result.rowCount) {
        if (expectedEntries.length > 0) {
          throw new ConflictException(
            'Nội dung đã thay đổi sau khi gửi đề xuất. Hãy tải lại và gửi lại thay đổi.',
          );
        }
        throw new NotFoundException('Bản ghi không còn tồn tại.');
      }
    }
  }

  private async toEditorRecords(
    tableName: (typeof EDITOR_TABLES)[number],
    rows: DatabaseRow[],
  ): Promise<EditorRecord[]> {
    if (rows.length === 0) return [];
    const columns = await this.getColumns(tableName);
    const primaryKey = columns.filter((column) => column.isPrimaryKey);
    if (primaryKey.length === 0) {
      throw new BadRequestException(
        `Bảng ${tableName} không có khóa chính để chỉnh sửa an toàn.`,
      );
    }
    return rows.map((row) => ({
      tableName,
      title: this.recordTitle(tableName, row),
      key: Object.fromEntries(
        primaryKey.map((column) => [column.columnName, row[column.columnName]]),
      ),
      fields: columns.map((column) => ({
        name: column.columnName,
        label: getEditorFieldLabel(column.columnName),
        dataType: column.dataType,
        nullable: column.isNullable === 'YES',
        editable:
          !column.isPrimaryKey &&
          column.isGenerated === 'NEVER' &&
          column.isIdentity === 'NO' &&
          !READ_ONLY_COLUMNS.has(column.columnName) &&
          column.dataType !== 'bytea',
        value: row[column.columnName],
      })),
    }));
  }

  private async getColumns(tableName: string): Promise<EditorColumn[]> {
    if (!EDITOR_TABLES.includes(tableName as (typeof EDITOR_TABLES)[number])) {
      throw new BadRequestException('Bảng dữ liệu không được phép chỉnh sửa.');
    }
    const result = await this.getPool().query<EditorColumn>(
      `SELECT c.column_name AS "columnName",
              c.data_type AS "dataType",
              c.udt_name AS "udtName",
              c.is_nullable AS "isNullable",
              c.character_maximum_length AS "characterMaximumLength",
              c.is_identity AS "isIdentity",
              c.is_generated AS "isGenerated",
              EXISTS (
                SELECT 1
                FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage kcu
                  ON kcu.constraint_catalog = tc.constraint_catalog
                 AND kcu.constraint_schema = tc.constraint_schema
                 AND kcu.constraint_name = tc.constraint_name
                WHERE tc.constraint_type = 'PRIMARY KEY'
                  AND tc.table_schema = c.table_schema
                  AND tc.table_name = c.table_name
                  AND kcu.column_name = c.column_name
              ) AS "isPrimaryKey"
       FROM information_schema.columns c
       WHERE c.table_schema = $1 AND c.table_name = $2
       ORDER BY c.ordinal_position`,
      [this.schemaName, tableName],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`Không tìm thấy bảng ${tableName}.`);
    }
    return result.rows;
  }

  private readUpdates(input: unknown): EditorUpdate[] {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu chỉnh sửa không hợp lệ.');
    }
    const updates = (input as Record<string, unknown>).updates;
    if (
      !Array.isArray(updates) ||
      updates.length === 0 ||
      updates.length > 100
    ) {
      throw new BadRequestException(
        'Danh sách nội dung chỉnh sửa không hợp lệ.',
      );
    }
    return updates.map((item) => {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) {
        throw new BadRequestException('Bản ghi chỉnh sửa không hợp lệ.');
      }
      const update = item as Record<string, unknown>;
      if (
        typeof update.tableName !== 'string' ||
        !EDITOR_TABLES.includes(
          update.tableName as (typeof EDITOR_TABLES)[number],
        ) ||
        typeof update.key !== 'object' ||
        update.key === null ||
        Array.isArray(update.key) ||
        typeof update.values !== 'object' ||
        update.values === null ||
        Array.isArray(update.values)
      ) {
        throw new BadRequestException('Bản ghi chỉnh sửa không hợp lệ.');
      }
      return {
        tableName: update.tableName,
        key: update.key as Record<string, unknown>,
        values: update.values as Record<string, unknown>,
      };
    });
  }

  private readEditableValues(
    input: Record<string, unknown>,
    columns: EditorColumn[],
  ): Record<string, unknown> {
    const metadata = new Map(
      columns.map((column) => [column.columnName, column]),
    );
    const values: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(input)) {
      const column = metadata.get(name);
      if (
        !column ||
        column.isPrimaryKey ||
        column.isGenerated !== 'NEVER' ||
        column.isIdentity !== 'NO' ||
        READ_ONLY_COLUMNS.has(name) ||
        column.dataType === 'bytea'
      ) {
        throw new BadRequestException(`Không thể chỉnh sửa trường ${name}.`);
      }
      if (value === null) {
        if (column.isNullable !== 'YES') {
          throw new BadRequestException(`Trường ${name} không được để trống.`);
        }
      } else if (column.dataType === 'boolean') {
        if (typeof value !== 'boolean') {
          throw new BadRequestException(`Giá trị trường ${name} không hợp lệ.`);
        }
      } else if (['json', 'jsonb'].includes(column.dataType)) {
        if (typeof value !== 'object') {
          throw new BadRequestException(
            `Dữ liệu JSON của trường ${name} không hợp lệ.`,
          );
        }
      } else if (column.dataType === 'ARRAY') {
        if (!Array.isArray(value)) {
          throw new BadRequestException(
            `Danh sách của trường ${name} không hợp lệ.`,
          );
        }
      } else if (typeof value !== 'string' && typeof value !== 'number') {
        throw new BadRequestException(`Giá trị trường ${name} không hợp lệ.`);
      }
      if (
        typeof value === 'string' &&
        column.characterMaximumLength !== null &&
        value.length > column.characterMaximumLength
      ) {
        throw new BadRequestException(
          `Trường ${name} vượt quá ${column.characterMaximumLength} ký tự.`,
        );
      }
      values[name] = value;
    }
    return values;
  }

  private recordTitle(tableName: string, row: DatabaseRow): string {
    if (
      tableName === 'chi_tiet_tien_ich' &&
      typeof row._ten_tien_ich === 'string' &&
      row._ten_tien_ich.trim()
    ) {
      const code =
        typeof row.ma_tien_ich === 'string' ? row.ma_tien_ich.trim() : '';
      return code ? `${row._ten_tien_ich} (${code})` : row._ten_tien_ich;
    }

    const titleFields: Record<string, string[]> = {
      thuc_the_diem_den: ['ten_tieng_viet', 'ma_thuc_the'],
      noi_dung_chi_tiet: ['ma_muc', 'loai_thuc_the'],
      hien_vat: ['ten_hien_vat', 'ma_hien_vat'],
      tien_ich: ['ten_tien_ich', 'ma_tien_ich'],
      chi_tiet_tien_ich: ['ma_tien_ich'],
      danh_nhan: ['ten_chinh_thuc', 'ma_danh_nhan'],
      chi_tiet_danh_nhan: ['ma_danh_nhan'],
      media: ['tieu_de', 'duong_dan_file'],
    };
    const title = (titleFields[tableName] ?? [])
      .map((field) => row[field])
      .find((value) => typeof value === 'string' && value.trim());
    if (
      tableName === 'noi_dung_chi_tiet' &&
      typeof title === 'string' &&
      title.trim()
    ) {
      const localizedTitle = getEditorFieldLabel(title);
      return localizedTitle === 'Trường dữ liệu chưa có nhãn tiếng Việt'
        ? 'Mục nội dung chi tiết'
        : localizedTitle;
    }
    if (typeof title === 'string' && title.trim()) return title;
    const recordId =
      typeof row.id === 'number' || typeof row.id === 'string' ? row.id : '';
    return `Bản ghi ${recordId}`;
  }

  private cleanText(value: unknown, maxLen = 2000): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.slice(0, maxLen);
  }

  private cleanDate(value: unknown, label: string): string | null {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return value;
  }

  private cleanCoord(value: unknown, min: number, max: number): number | null {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    if (!Number.isFinite(n) || n < min || n > max) return null;
    return n;
  }

  private cleanCode(value: unknown, label: string): string {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw || raw.length > 100 || !/^[A-Za-z0-9._-]+$/u.test(raw)) {
      throw new BadRequestException(`Mã ${label} không hợp lệ.`);
    }
    return raw;
  }

  private async resolveDestinationContext(
    client: PoolClient,
    placeId: number,
  ): Promise<{
    id: number;
    maThucThe: string;
    lat: number | null;
    lng: number | null;
  }> {
    const res = await client.query<{
      id: number;
      ma_thuc_the: string;
      vi_do: string | number | null;
      kinh_do: string | number | null;
    }>(
      `SELECT id, ma_thuc_the, vi_do, kinh_do
       FROM ${this.qualifiedTable('thuc_the_diem_den')}
       WHERE id = $1`,
      [placeId],
    );
    const row = res.rows[0];
    if (!row || !row.ma_thuc_the) {
      throw new NotFoundException('Không tìm thấy địa điểm.');
    }
    return {
      id: Number(row.id),
      maThucThe: String(row.ma_thuc_the),
      lat: row.vi_do === null ? null : Number(row.vi_do),
      lng: row.kinh_do === null ? null : Number(row.kinh_do),
    };
  }

  private async resolveDestinationAreaCodes(
    client: PoolClient,
    placeId: number,
  ): Promise<string[]> {
    const result = await client.query<{ code: string }>(
      `WITH RECURSIVE destination_tree(id, ma_thuc_the) AS (
         SELECT id, ma_thuc_the
         FROM ${this.qualifiedTable('thuc_the_diem_den')}
         WHERE id = $1
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM ${this.qualifiedTable('thuc_the_diem_den')} AS child
         JOIN destination_tree AS parent ON child.ma_cha = parent.ma_thuc_the
       )
       SELECT ma_thuc_the AS code FROM destination_tree`,
      [placeId],
    );
    return result.rows.map((row) => row.code);
  }

  async createAmenity(placeId: number, body: unknown) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu tiện ích không hợp lệ.');
    }
    const input = body as Record<string, unknown>;
    const name = this.cleanText(input.name, 250);
    if (!name) {
      throw new BadRequestException('Vui lòng nhập tên tiện ích.');
    }
    const nameEn = this.cleanText(input.nameEn, 250);
    const category = this.cleanText(input.category, 150) || 'Tiện ích du lịch';
    const location = this.cleanText(input.location, 500);
    const hours = this.cleanText(input.hours, 150) || '07:00 - 17:30 hằng ngày';
    const status = this.cleanText(input.status, 150) || 'Đang hoạt động tốt';
    const free = this.cleanText(input.free, 120) || 'Miễn phí';
    const price = this.cleanText(input.price, 300);
    const capacity = this.cleanText(input.capacity, 300);
    const equipment = this.cleanText(input.equipment, 1000);
    const accessibility = this.cleanText(input.accessibility, 500);
    const operator = this.cleanText(input.operator, 250);
    const phone = this.cleanText(input.phone, 50);
    const paymentMethods = this.cleanText(input.paymentMethods, 250);
    const signage = this.cleanText(input.signage, 500);
    const notes = this.cleanText(input.notes, 1000);
    const imageUrl = this.cleanText(input.imageUrl, 1000);

    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const lat = this.cleanCoord(input.latitude, -90, 90) ?? dest.lat;
      const lng = this.cleanCoord(input.longitude, -180, 180) ?? dest.lng;
      const code = `TI-${placeId}-${Date.now().toString(36).toUpperCase()}`;

      await client.query(
        `INSERT INTO ${this.qualifiedTable('tien_ich')} (
           ma_tien_ich, ma_thuc_the, ten_tien_ich, ten_tieng_anh, ten_tien_ich_en,
           loai_hinh_tien_ich, phuong_thuc_thanh_toan, bien_chi_dan, ghi_chu_dac_biet,
           muc_do_tin_cay, ngay_cap_nhat_gan_nhat, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4::varchar, $4::text,
           $5, $6, $7, $8,
           'Cao', CURRENT_DATE, NOW(), NOW()
         )`,
        [
          code,
          dest.maThucThe,
          name,
          nameEn,
          category,
          paymentMethods,
          signage,
          notes,
        ],
      );

      await client.query(
        `INSERT INTO ${this.qualifiedTable('chi_tiet_tien_ich')} (
           ma_tien_ich, vi_tri_cu_the, vi_do, kinh_do,
           suc_chua_cong_suat, trang_thiet_bi, gio_hoat_dong, tinh_trang_hoat_dong,
           mien_phi, muc_gia_dich_vu, ho_tro_nguoi_khuyet_tat,
           don_vi_van_hanh, so_dien_thoai_ho_tro, ghi_chu,
           created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4,
           $5, $6, $7, $8,
           $9, $10, $11,
           $12, $13, $14,
           NOW(), NOW()
         )`,
        [
          code,
          location,
          lat,
          lng,
          capacity,
          equipment,
          hours,
          status,
          free,
          price,
          accessibility,
          operator,
          phone,
          notes,
        ],
      );

      if (imageUrl) {
        await client.query(
          `INSERT INTO ${this.qualifiedTable('media')} (
             ma_thuc_the, loai_media, tieu_de, duong_dan_file, thumbnail,
             mo_ta, thu_tu_hien_thi, doi_tuong_loai, trang_thai, vi_do, kinh_do, ngay_tao
           ) VALUES (
             $1, 'image', $2, $3, $3,
             $4, 1, 'tien_ich', TRUE, $5, $6, NOW()
           )`,
          [code, name, imageUrl, `Ảnh tiện ích ${name}`, lat, lng],
        );
      }

      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async updateAmenity(placeId: number, rawCode: string, body: unknown) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu cập nhật tiện ích không hợp lệ.');
    }
    const code = this.cleanCode(rawCode, 'tiện ích');
    const input = body as Record<string, unknown>;
    const name = this.cleanText(input.name, 250);
    if (!name) {
      throw new BadRequestException('Vui lòng nhập tên tiện ích.');
    }
    const nameEn = this.cleanText(input.nameEn, 250);
    const category = this.cleanText(input.category, 150);
    const location = this.cleanText(input.location, 500);
    const hours = this.cleanText(input.hours, 150);
    const status = this.cleanText(input.status, 150);
    const free = this.cleanText(input.free, 120);
    const price = this.cleanText(input.price, 300);
    const capacity = this.cleanText(input.capacity, 300);
    const equipment = this.cleanText(input.equipment, 1000);
    const accessibility = this.cleanText(input.accessibility, 500);
    const operator = this.cleanText(input.operator, 250);
    const phone = this.cleanText(input.phone, 50);
    const paymentMethods = this.cleanText(input.paymentMethods, 250);
    const signage = this.cleanText(input.signage, 500);
    const notes = this.cleanText(input.notes, 1000);
    const imageUrl = this.cleanText(input.imageUrl, 1000);

    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const lat = this.cleanCoord(input.latitude, -90, 90);
      const lng = this.cleanCoord(input.longitude, -180, 180);

      const updated = await client.query(
        `UPDATE ${this.qualifiedTable('tien_ich')}
         SET ten_tien_ich = $3,
             ten_tieng_anh = COALESCE($4::varchar, ten_tieng_anh),
             ten_tien_ich_en = COALESCE($4::text, ten_tien_ich_en),
             loai_hinh_tien_ich = COALESCE($5, loai_hinh_tien_ich),
             phuong_thuc_thanh_toan = $6,
             bien_chi_dan = $7,
             ghi_chu_dac_biet = $8,
             ngay_cap_nhat_gan_nhat = CURRENT_DATE,
             updated_at = NOW()
         WHERE ma_tien_ich = $1 AND ma_thuc_the = $2
         RETURNING ma_tien_ich`,
        [
          code,
          dest.maThucThe,
          name,
          nameEn,
          category,
          paymentMethods,
          signage,
          notes,
        ],
      );
      if (updated.rows.length === 0) {
        throw new NotFoundException(
          'Không tìm thấy tiện ích thuộc địa điểm này.',
        );
      }

      const detailExists = await client.query(
        `SELECT 1 FROM ${this.qualifiedTable('chi_tiet_tien_ich')} WHERE ma_tien_ich = $1 LIMIT 1`,
        [code],
      );
      if (detailExists.rows.length > 0) {
        await client.query(
          `UPDATE ${this.qualifiedTable('chi_tiet_tien_ich')}
           SET vi_tri_cu_the = $2,
               vi_do = COALESCE($3, vi_do),
               kinh_do = COALESCE($4, kinh_do),
               suc_chua_cong_suat = $5,
               trang_thiet_bi = $6,
               gio_hoat_dong = $7,
               tinh_trang_hoat_dong = $8,
               mien_phi = $9,
               muc_gia_dich_vu = $10,
               ho_tro_nguoi_khuyet_tat = $11,
               don_vi_van_hanh = $12,
               so_dien_thoai_ho_tro = $13,
               ghi_chu = $14,
               updated_at = NOW()
           WHERE ma_tien_ich = $1`,
          [
            code,
            location,
            lat,
            lng,
            capacity,
            equipment,
            hours,
            status,
            free,
            price,
            accessibility,
            operator,
            phone,
            notes,
          ],
        );
      } else {
        await client.query(
          `INSERT INTO ${this.qualifiedTable('chi_tiet_tien_ich')} (
             ma_tien_ich, vi_tri_cu_the, vi_do, kinh_do,
             suc_chua_cong_suat, trang_thiet_bi, gio_hoat_dong, tinh_trang_hoat_dong,
             mien_phi, muc_gia_dich_vu, ho_tro_nguoi_khuyet_tat,
             don_vi_van_hanh, so_dien_thoai_ho_tro, ghi_chu,
             created_at, updated_at
           ) VALUES (
             $1, $2, $3, $4,
             $5, $6, $7, $8,
             $9, $10, $11,
             $12, $13, $14,
             NOW(), NOW()
           )`,
          [
            code,
            location,
            lat ?? dest.lat,
            lng ?? dest.lng,
            capacity,
            equipment,
            hours,
            status,
            free,
            price,
            accessibility,
            operator,
            phone,
            notes,
          ],
        );
      }

      if (imageUrl !== null) {
        await client.query(
          `DELETE FROM ${this.qualifiedTable('media')} WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'tien_ich'`,
          [code],
        );
        await client.query(
          `INSERT INTO ${this.qualifiedTable('media')} (
             ma_thuc_the, loai_media, tieu_de, duong_dan_file, thumbnail,
             mo_ta, thu_tu_hien_thi, doi_tuong_loai, trang_thai, vi_do, kinh_do, ngay_tao
           ) VALUES (
             $1, 'image', $2, $3, $3,
             $4, 1, 'tien_ich', TRUE, $5, $6, NOW()
           )`,
          [
            code,
            name,
            imageUrl,
            `Ảnh tiện ích ${name}`,
            lat ?? dest.lat,
            lng ?? dest.lng,
          ],
        );
      }

      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteAmenity(placeId: number, rawCode: string) {
    const code = this.cleanCode(rawCode, 'tiện ích');
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const exists = await client.query(
        `SELECT ma_tien_ich FROM ${this.qualifiedTable('tien_ich')} WHERE ma_tien_ich = $1 AND ma_thuc_the = $2`,
        [code, dest.maThucThe],
      );
      if (exists.rows.length === 0) {
        throw new NotFoundException(
          'Không tìm thấy tiện ích thuộc địa điểm này.',
        );
      }
      await client.query(
        `DELETE FROM ${this.qualifiedTable('media')} WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'tien_ich'`,
        [code],
      );
      await client.query(
        `DELETE FROM ${this.qualifiedTable('chi_tiet_tien_ich')} WHERE ma_tien_ich = $1`,
        [code],
      );
      await client.query(
        `DELETE FROM ${this.qualifiedTable('tien_ich')} WHERE ma_tien_ich = $1 AND ma_thuc_the = $2`,
        [code, dest.maThucThe],
      );
      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async createArtifact(placeId: number, body: unknown) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu hiện vật không hợp lệ.');
    }
    const input = body as Record<string, unknown>;
    const name = this.cleanText(input.name, 250);
    if (!name) {
      throw new BadRequestException('Vui lòng nhập tên hiện vật.');
    }
    const nameEn = this.cleanText(input.nameEn, 250);
    const category = this.cleanText(input.category, 150) || 'Hiện vật lịch sử';
    const period = this.cleanText(input.period, 200);
    const material = this.cleanText(input.material, 250);
    const size = this.cleanText(input.size, 200);
    const condition = this.cleanText(input.condition, 250) || 'Bảo quản tốt';
    const location = this.cleanText(input.location, 500);
    const description = this.cleanText(input.description, 2000);
    const historicalValue = this.cleanText(input.historicalValue, 1000);
    const culturalValue = this.cleanText(input.culturalValue, 1000);
    const artisticValue = this.cleanText(input.artisticValue, 1000);
    const relatedFigures = this.cleanText(input.relatedFigures, 500);
    const relatedEvents = this.cleanText(input.relatedEvents, 500);
    const imageUrl = this.cleanText(input.imageUrl, 1000);

    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const lat = this.cleanCoord(input.latitude, -90, 90) ?? dest.lat;
      const lng = this.cleanCoord(input.longitude, -180, 180) ?? dest.lng;
      const code = `HV-${placeId}-${Date.now().toString(36).toUpperCase()}`;

      await client.query(
        `INSERT INTO ${this.qualifiedTable('hien_vat')} (
           ma_hien_vat, ma_thuc_the, ten_hien_vat, ten_tieng_anh, ten_hien_vat_en,
           loai_hien_vat, nien_dai, chat_lieu, kich_thuoc, tinh_trang_bao_quan,
           vi_do, kinh_do, vi_tri_dat_de,
           gia_tri_lich_su, gia_tri_van_hoa, gia_tri_nghe_thuat,
           cau_chuyen_lich_su, noi_dung_thuyet_minh_ai,
           nhan_vat_lich_su_lien_quan, su_kien_lien_quan,
           cho_phep_chup_anh, anh, muc_do_tin_cay, ngay_khao_sat, ngay_tao, ngay_cap_nhat
         ) VALUES (
           $1, $2, $3, $4::varchar, $4::text,
           $5, $6, $7, $8, $9,
           $10, $11, $12,
           $13, $14, $15,
           $16, $16,
           $17, $18,
           TRUE, $19, 'Cao', CURRENT_DATE, NOW(), NOW()
         )`,
        [
          code,
          dest.maThucThe,
          name,
          nameEn,
          category,
          period,
          material,
          size,
          condition,
          lat,
          lng,
          location,
          historicalValue,
          culturalValue,
          artisticValue,
          description,
          relatedFigures,
          relatedEvents,
          imageUrl,
        ],
      );

      if (imageUrl) {
        await client.query(
          `INSERT INTO ${this.qualifiedTable('media')} (
             ma_thuc_the, loai_media, tieu_de, duong_dan_file, thumbnail,
             mo_ta, thu_tu_hien_thi, doi_tuong_loai, trang_thai, vi_do, kinh_do, ngay_tao
           ) VALUES (
             $1, 'image', $2, $3, $3,
             $4, 1, 'hien_vat', TRUE, $5, $6, NOW()
           )`,
          [code, name, imageUrl, `Ảnh hiện vật ${name}`, lat, lng],
        );
      }

      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async updateArtifact(placeId: number, rawCode: string, body: unknown) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu cập nhật hiện vật không hợp lệ.');
    }
    const code = this.cleanCode(rawCode, 'hiện vật');
    const input = body as Record<string, unknown>;
    const name = this.cleanText(input.name, 250);
    if (!name) {
      throw new BadRequestException('Vui lòng nhập tên hiện vật.');
    }
    const nameEn = this.cleanText(input.nameEn, 250);
    const category = this.cleanText(input.category, 150);
    const period = this.cleanText(input.period, 200);
    const material = this.cleanText(input.material, 250);
    const size = this.cleanText(input.size, 200);
    const condition = this.cleanText(input.condition, 250);
    const location = this.cleanText(input.location, 500);
    const description = this.cleanText(input.description, 2000);
    const historicalValue = this.cleanText(input.historicalValue, 1000);
    const culturalValue = this.cleanText(input.culturalValue, 1000);
    const artisticValue = this.cleanText(input.artisticValue, 1000);
    const relatedFigures = this.cleanText(input.relatedFigures, 500);
    const relatedEvents = this.cleanText(input.relatedEvents, 500);
    const imageUrl = this.cleanText(input.imageUrl, 1000);

    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const lat = this.cleanCoord(input.latitude, -90, 90);
      const lng = this.cleanCoord(input.longitude, -180, 180);

      const updated = await client.query(
        `UPDATE ${this.qualifiedTable('hien_vat')}
         SET ten_hien_vat = $3,
             ten_tieng_anh = COALESCE($4::varchar, ten_tieng_anh),
             ten_hien_vat_en = COALESCE($4::text, ten_hien_vat_en),
             loai_hien_vat = COALESCE($5, loai_hien_vat),
             nien_dai = $6,
             chat_lieu = $7,
             kich_thuoc = $8,
             tinh_trang_bao_quan = $9,
             vi_do = COALESCE($10, vi_do),
             kinh_do = COALESCE($11, kinh_do),
             vi_tri_dat_de = $12,
             gia_tri_lich_su = $13,
             gia_tri_van_hoa = $14,
             gia_tri_nghe_thuat = $15,
             cau_chuyen_lich_su = $16,
             noi_dung_thuyet_minh_ai = $16,
             nhan_vat_lich_su_lien_quan = $17,
             su_kien_lien_quan = $18,
             anh = COALESCE($19, anh),
             ngay_cap_nhat = NOW()
         WHERE ma_hien_vat = $1 AND ma_thuc_the = $2
         RETURNING ma_hien_vat`,
        [
          code,
          dest.maThucThe,
          name,
          nameEn,
          category,
          period,
          material,
          size,
          condition,
          lat,
          lng,
          location,
          historicalValue,
          culturalValue,
          artisticValue,
          description,
          relatedFigures,
          relatedEvents,
          imageUrl,
        ],
      );
      if (updated.rows.length === 0) {
        throw new NotFoundException(
          'Không tìm thấy hiện vật thuộc địa điểm này.',
        );
      }

      if (imageUrl !== null) {
        await client.query(
          `DELETE FROM ${this.qualifiedTable('media')} WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'hien_vat'`,
          [code],
        );
        await client.query(
          `INSERT INTO ${this.qualifiedTable('media')} (
             ma_thuc_the, loai_media, tieu_de, duong_dan_file, thumbnail,
             mo_ta, thu_tu_hien_thi, doi_tuong_loai, trang_thai, vi_do, kinh_do, ngay_tao
           ) VALUES (
             $1, 'image', $2, $3, $3,
             $4, 1, 'hien_vat', TRUE, $5, $6, NOW()
           )`,
          [
            code,
            name,
            imageUrl,
            `Ảnh hiện vật ${name}`,
            lat ?? dest.lat,
            lng ?? dest.lng,
          ],
        );
      }

      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteArtifact(placeId: number, rawCode: string) {
    const code = this.cleanCode(rawCode, 'hiện vật');
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const exists = await client.query(
        `SELECT ma_hien_vat FROM ${this.qualifiedTable('hien_vat')} WHERE ma_hien_vat = $1 AND ma_thuc_the = $2`,
        [code, dest.maThucThe],
      );
      if (exists.rows.length === 0) {
        throw new NotFoundException(
          'Không tìm thấy hiện vật thuộc địa điểm này.',
        );
      }
      await client.query(
        `DELETE FROM ${this.qualifiedTable('media')} WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'hien_vat'`,
        [code],
      );
      await client.query(
        `DELETE FROM ${this.qualifiedTable('hien_vat')} WHERE ma_hien_vat = $1 AND ma_thuc_the = $2`,
        [code, dest.maThucThe],
      );
      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  private parseFigureInput(body: unknown) {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu danh nhân không hợp lệ.');
    }
    const input = body as Record<string, unknown>;
    const name = this.cleanText(input.name, 250);
    if (!name) {
      throw new BadRequestException('Vui lòng nhập tên danh nhân.');
    }
    return {
      name,
      nameEn: this.cleanText(input.nameEn, 250),
      birthName: this.cleanText(input.birthName, 250),
      alternateNames: this.cleanText(input.alternateNames, 1000),
      role: this.cleanText(input.role, 250),
      title: this.cleanText(input.title, 250),
      period: this.cleanText(input.period, 250),
      birthDate: this.cleanDate(input.birthDate, 'Ngày sinh'),
      deathDate: this.cleanDate(input.deathDate, 'Ngày mất'),
      hometown: this.cleanText(input.hometown, 500),
      birthplace: this.cleanText(input.birthplace, 500),
      burialPlace: this.cleanText(input.burialPlace, 500),
      biography: this.cleanText(input.biography, 5000),
      achievements: this.cleanText(input.achievements, 5000),
      regionalContribution: this.cleanText(input.regionalContribution, 5000),
      thought: this.cleanText(input.thought, 5000),
      works: this.cleanText(input.works, 5000),
      family: this.cleanText(input.family, 2000),
      memorialSites: this.cleanText(input.memorialSites, 2000),
      dataSource: this.cleanText(input.dataSource, 2000),
      confidence: this.cleanText(input.confidence, 100),
      imageUrl: this.cleanText(input.imageUrl, 1000),
      hasImageUrl: Object.prototype.hasOwnProperty.call(input, 'imageUrl'),
    };
  }

  private async ensureFigureImage(
    client: PoolClient,
    code: string,
    name: string,
    imageUrl: string | null,
  ): Promise<void> {
    if (!imageUrl) return;
    await client.query(
      `INSERT INTO ${this.qualifiedTable('media')} (
         ma_thuc_the, loai_media, tieu_de, duong_dan_file, thumbnail,
         mo_ta, thu_tu_hien_thi, doi_tuong_loai, trang_thai, ngay_tao
       )
       SELECT $1, 'image', $2, $3, $3,
              $4, 1, 'danh_nhan', TRUE, NOW()
       WHERE NOT EXISTS (
         SELECT 1 FROM ${this.qualifiedTable('media')}
         WHERE ma_thuc_the = $1
           AND doi_tuong_loai = 'danh_nhan'
           AND loai_media = 'image'
           AND duong_dan_file = $3
       )`,
      [code, name, imageUrl, `Ảnh danh nhân ${name}`],
    );
  }

  async createFigure(placeId: number, body: unknown) {
    const figure = this.parseFigureInput(body);
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      const dest = await this.resolveDestinationContext(client, placeId);
      const code = `DN-${placeId}-${Date.now().toString(36).toUpperCase()}`;

      await client.query(
        `INSERT INTO ${this.qualifiedTable('danh_nhan')} (
           ma_danh_nhan, ma_thuc_the, ten_chinh_thuc, ten_chinh_thuc_en,
           ten_tieng_anh, ten_khai_sinh, ten_tu_hieu, loai_nhan_vat, danh_hieu,
           thoi_ky_lich_su, sinh_duong_lich, mat_duong_lich, que_quan_goc,
           noi_sinh, noi_an_tang, muc_do_tin_cay, ngay_cap_nhat_gan_nhat,
           created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $4, $5, $6, $7, $8,
           $9, $10::date, $11::date, $12, $13, $14, $15,
           CURRENT_DATE, NOW(), NOW()
         )`,
        [
          code,
          dest.maThucThe,
          figure.name,
          figure.nameEn,
          figure.birthName,
          figure.alternateNames,
          figure.role,
          figure.title,
          figure.period,
          figure.birthDate,
          figure.deathDate,
          figure.hometown,
          figure.birthplace,
          figure.burialPlace,
          figure.confidence,
        ],
      );
      await client.query(
        `INSERT INTO ${this.qualifiedTable('chi_tiet_danh_nhan')} AS detail (
           ma_danh_nhan, tom_tat_tieu_su, cong_trang_noi_bat,
           dong_gop_xu_nghe, tu_tuong_triet_ly, tac_pham_truoc_tac,
           than_phu_than_mau_dong_ho, di_tich_tho_tuong, nguon_tham_chieu,
           dc_source, logo, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, NOW(), NOW()
         )`,
        [
          code,
          figure.biography,
          figure.achievements,
          figure.regionalContribution,
          figure.thought,
          figure.works,
          figure.family,
          figure.memorialSites,
          figure.dataSource,
          figure.imageUrl,
        ],
      );
      await this.ensureFigureImage(client, code, figure.name, figure.imageUrl);
      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async updateFigure(placeId: number, rawCode: string, body: unknown) {
    const code = this.cleanCode(rawCode, 'danh nhân');
    const figure = this.parseFigureInput(body);
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      await this.resolveDestinationContext(client, placeId);
      const areaCodes = await this.resolveDestinationAreaCodes(client, placeId);
      const updated = await client.query(
        `UPDATE ${this.qualifiedTable('danh_nhan')}
         SET ten_chinh_thuc = $3,
             ten_chinh_thuc_en = $4,
             ten_tieng_anh = $4,
             ten_khai_sinh = $5,
             ten_tu_hieu = $6,
             loai_nhan_vat = $7,
             danh_hieu = $8,
             thoi_ky_lich_su = $9,
             sinh_duong_lich = $10::date,
             mat_duong_lich = $11::date,
             que_quan_goc = $12,
             noi_sinh = $13,
             noi_an_tang = $14,
             muc_do_tin_cay = $15,
             ngay_cap_nhat_gan_nhat = CURRENT_DATE,
             updated_at = NOW()
         WHERE ma_danh_nhan = $1 AND ma_thuc_the = ANY($2::text[])
         RETURNING ma_danh_nhan`,
        [
          code,
          areaCodes,
          figure.name,
          figure.nameEn,
          figure.birthName,
          figure.alternateNames,
          figure.role,
          figure.title,
          figure.period,
          figure.birthDate,
          figure.deathDate,
          figure.hometown,
          figure.birthplace,
          figure.burialPlace,
          figure.confidence,
        ],
      );
      if (updated.rows.length === 0) {
        throw new NotFoundException(
          'Không tìm thấy danh nhân thuộc địa điểm này.',
        );
      }

      await client.query(
        `INSERT INTO ${this.qualifiedTable('chi_tiet_danh_nhan')} AS detail (
           ma_danh_nhan, tom_tat_tieu_su, cong_trang_noi_bat,
           dong_gop_xu_nghe, tu_tuong_triet_ly, tac_pham_truoc_tac,
           than_phu_than_mau_dong_ho, di_tich_tho_tuong, nguon_tham_chieu,
           dc_source, logo, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, NOW(), NOW()
         )
         ON CONFLICT (ma_danh_nhan) DO UPDATE
         SET tom_tat_tieu_su = EXCLUDED.tom_tat_tieu_su,
             cong_trang_noi_bat = EXCLUDED.cong_trang_noi_bat,
             dong_gop_xu_nghe = EXCLUDED.dong_gop_xu_nghe,
             tu_tuong_triet_ly = EXCLUDED.tu_tuong_triet_ly,
             tac_pham_truoc_tac = EXCLUDED.tac_pham_truoc_tac,
             than_phu_than_mau_dong_ho = EXCLUDED.than_phu_than_mau_dong_ho,
             di_tich_tho_tuong = EXCLUDED.di_tich_tho_tuong,
             nguon_tham_chieu = EXCLUDED.nguon_tham_chieu,
             dc_source = EXCLUDED.dc_source,
             logo = CASE WHEN $11 THEN $10 ELSE detail.logo END,
             updated_at = NOW()`,
        [
          code,
          figure.biography,
          figure.achievements,
          figure.regionalContribution,
          figure.thought,
          figure.works,
          figure.family,
          figure.memorialSites,
          figure.dataSource,
          figure.imageUrl,
          figure.hasImageUrl,
        ],
      );
      if (figure.hasImageUrl) {
        await this.ensureFigureImage(
          client,
          code,
          figure.name,
          figure.imageUrl,
        );
      }

      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteFigure(placeId: number, rawCode: string) {
    const code = this.cleanCode(rawCode, 'danh nhân');
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      await this.resolveDestinationContext(client, placeId);
      const areaCodes = await this.resolveDestinationAreaCodes(client, placeId);
      const exists = await client.query(
        `SELECT ma_danh_nhan
         FROM ${this.qualifiedTable('danh_nhan')}
         WHERE ma_danh_nhan = $1 AND ma_thuc_the = ANY($2::text[])`,
        [code, areaCodes],
      );
      if (exists.rows.length === 0) {
        throw new NotFoundException(
          'Không tìm thấy danh nhân thuộc địa điểm này.',
        );
      }
      await client.query(
        `DELETE FROM ${this.qualifiedTable('media')}
         WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'danh_nhan'`,
        [code],
      );
      await client.query(
        `DELETE FROM ${this.qualifiedTable('chi_tiet_danh_nhan')}
         WHERE ma_danh_nhan = $1`,
        [code],
      );
      await client.query(
        `DELETE FROM ${this.qualifiedTable('danh_nhan')}
         WHERE ma_danh_nhan = $1 AND ma_thuc_the = ANY($2::text[])`,
        [code, areaCodes],
      );
      await client.query('COMMIT');
      return { ok: true, code };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  private recordKey(tableName: string, key: Record<string, unknown>): string {
    const entries: [string, unknown][] = Object.entries(key).map(
      ([name, value]) => [
        name,
        typeof value === 'number' ? String(value) : value,
      ],
    );
    return `${tableName}:${JSON.stringify(
      entries.sort(([left], [right]) => left.localeCompare(right)),
    )}`;
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }

  private qualifiedTable(tableName: string): string {
    return `${this.quoteIdentifier(this.schemaName)}.${this.quoteIdentifier(tableName)}`;
  }

  private get schemaName(): string {
    return this.configService.get<string>('TEST_DB_SCHEMA') || 'public';
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho trình chỉnh sửa địa điểm.',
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
