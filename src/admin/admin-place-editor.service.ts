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
import { getEditorFieldLabel } from './editor-field-labels.js';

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
         WHERE (doi_tuong_loai = 'thuc_the_diem_den' AND ma_thuc_the = $1)
            OR (doi_tuong_loai = 'hien_vat' AND ma_thuc_the = ANY($2::text[]))
            OR (doi_tuong_loai = 'tien_ich' AND ma_thuc_the = ANY($3::text[]))
            OR (doi_tuong_loai = 'danh_nhan' AND ma_thuc_the = ANY($4::text[]))
         ORDER BY thu_tu_hien_thi NULLS LAST, id`,
        [String(root.id), artifactIds, amenityCodes, figureCodes],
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

  private recordKey(tableName: string, key: Record<string, unknown>): string {
    return `${tableName}:${JSON.stringify(
      Object.entries(key).sort(([left], [right]) => left.localeCompare(right)),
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
