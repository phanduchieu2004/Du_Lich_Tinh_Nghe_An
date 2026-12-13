import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { Pool, type PoolClient } from 'pg';

export interface ColumnMetadata {
  columnName: string;
  dataType: string;
  isNullable: 'YES' | 'NO';
  columnDefault: string | null;
  isIdentity: 'YES' | 'NO';
  isGenerated: string;
  isPrimaryKey: boolean;
  udtName?: string;
}

interface TableMetadata {
  tableName: string;
  schemaName: string;
  columns: ColumnMetadata[];
}

type JsonRecord = Record<string, unknown>;

const PAGE_SIZE = 50;
const LIBRARY_PAGE_SIZE = 12;
const HIDDEN_TABLES_FROM_DATABASE_UI = [
  'spatial_ref_sys',
  'cam_nang_dien_tu',
  'noi_dung_thuc_the',
  'media_360_hotspots',
  'du_lieu_han_nom',
  'bao_ton',
  'admin_accounts',
  'admin_sessions',
  'users',
];

const ADMIN_DATABASE_HIDDEN_TABLES = [
  ...HIDDEN_TABLES_FROM_DATABASE_UI,
  'media',
];

export interface TableRowsPage {
  table: string;
  schema: string;
  columns: ColumnMetadata[];
  primaryKey: string[];
  rows: JsonRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EditableTableRow {
  columns: ColumnMetadata[];
  columnsByLanguage: Record<DatabaseLanguage, ColumnMetadata[]>;
  primaryKey: string[];
  row: JsonRecord;
}

export interface AdminTourismPage {
  category: 'destinations' | 'festivals' | 'best-times';
  rows: JsonRecord[];
  parent: JsonRecord | null;
  total: number;
  page: number;
  pageSize: number;
}

export type DatabaseLanguage = 'vi' | 'en' | 'lo';

export interface LibraryEntry {
  id: number;
  code: string;
  name: string;
  englishName: string | null;
  parentName: string | null;
  category: string;
  level: string | null;
  imageUrl: string | null;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  summary: string | null;
  history: string | null;
  highlight: string | null;
  bestTime: string | null;
  eventDates: string | null;
}

export interface LibraryCategory {
  value: string;
  count: number;
}

export interface DigitalLibraryPage {
  entries: LibraryEntry[];
  categories: LibraryCategory[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Handbook {
  id: number;
  title: string;
  title_en: string | null;
  title_lo?: string | null;
  description: string | null;
  description_en: string | null;
  description_lo?: string | null;
  category: string;
  category_en: string | null;
  category_lo?: string | null;
  file_name: string;
  file_size: number;
  is_published: boolean;
  display_order: number;
  created_at: Date;
}

export interface HandbookFile {
  file_name: string;
  file_data: Buffer;
}

interface PreparedImportRow {
  rowNumber: number;
  sourceId: string;
  values: JsonRecord;
  parentCode?: string;
}

interface PreparedImportSheet {
  tableName: string;
  schemaName: string;
  columns: ColumnMetadata[];
  rows: PreparedImportRow[];
  parentTableName?: string;
  parentForeignKey?: ImportForeignKey[];
}

interface ImportForeignKey {
  constraintName: string;
  childTable: string;
  childColumn: string;
  parentTable: string;
  parentColumn: string;
}

interface PreparedWorkbook {
  sheets: PreparedImportSheet[];
  foreignKeys: ImportForeignKey[];
  errors: string[];
  warnings: string[];
  totalRows: number;
}

export interface ExcelImportResult {
  totalRows: number;
  tables: Array<{ tableName: string; rowCount: number }>;
  warnings: string[];
  createdDestinations?: number;
  updatedDestinations?: number;
}

export type TourismExcelImportMode = 'add' | 'update';

const IMPORT_TABLE_ALIASES: Record<string, string> = {
  mau_1b_khu_vuc: 'thuc_the_diem_den',
  '1b_khu_vuc': 'thuc_the_diem_den',
  khu_vuc: 'thuc_the_diem_den',
  mau_1c_hien_vat: 'hien_vat',
  '1c_hien_vat': 'hien_vat',
  mau_1d_tien_ich: 'tien_ich',
  '1d_tien_ich': 'tien_ich',
};

const IMPORT_COLUMN_ALIASES: Record<
  string,
  Record<string, string | string[]>
> = {
  phan_khu: {
    ma_khu_vuc: 'ma_phan_khu',
    ma_khu_vuc_cha: ['ma_phan_khu_cha', 'parent_id'],
    ten_khu_vuc: ['ten_phan_khu', 'ten_tieng_viet'],
    loai_khu_vuc: ['loai_thuc_the', 'loai_phan_khu'],
    name: 'ten_phan_khu',
    name_en: 'ten_tieng_anh',
    area_m2: 'dien_tich',
    dien_tich_m2: 'dien_tich',
    mo_ta_chung: 'mo_ta',
    cap_do_diem_den: ['destination_level', 'cap_do_diem_den'],
    cap_tang: 'floor_level',
    thoi_diem_tham_quan_dep_nhat: 'thoi_diem_dep_nhat',
    thoi_gian_mo_cua: ['gio_mo_cua', 'thoi_gian_mo_cua'],
    thoi_gian_tham_quan_trung_binh: [
      'thoi_luong_tham_quan_trung_binh',
      'thoi_gian_tham_quan_trung_binh',
    ],
    thu_tu_tham_quan: ['thu_tu_tham_quan', 'thu_tu'],
    tiep_can_nguoi_khuyet_tat: [
      'tiep_can_nguoi_khuyet_tat',
      'ho_tro_nguoi_khuyet_tat',
    ],
    noi_dung_thuyet_minh: ['noi_dung_thuyet_minh', 'thuyet_minh'],
    tu_khoa_tieng_anh: ['tu_khoa_tieng_anh', 'keywords_en'],
    cau_chuyen_ke: ['cau_chuyen_ke', 'cau_chuyen'],
    co_panorama_360: ['has_panorama_360', 'co_panorama_360'],
    co_audio_guide: ['has_audio_guide', 'co_audio_guide'],
    doi_tuong_lien_quan: ['obj_lien_quan', 'doi_tuong_lien_quan'],
    tien_ich_lien_quan: ['amenity_lien_quan', 'tien_ich_lien_quan'],
    muc_do_tin_cay: ['muc_do_tin_cay', 'do_tin_cay'],
    phien_ban_du_lieu: ['version_data', 'phien_ban_du_lieu'],
  },
  thuc_the_diem_den: {
    dien_tich_m2: 'dien_tich',
    mo_ta_chung: 'mo_ta_ngan',
    thu_tu_tham_quan: 'thu_tu_hien_thi',
    ten_goi_khac: 'ten_khac',
    ten_khac: 'ten_goi_khac',
    ten_tieng_anh: 'name_en',
    cap_tang: 'floor_level',
    tiep_can_nguoi_khuyet_tat: 'tiep_can_khuyet_tat',
    thoi_diem_tham_quan_dep_nhat: 'thoi_diem_dep_nhat',
    thoi_gian_tham_quan_trung_binh: [
      'thoi_gian_tham_quan_tb',
      'thoi_luong_tham_quan_trung_binh',
    ],
    thoi_gian_tham_quan_tb: [
      'thoi_luong_tham_quan_trung_binh',
      'thoi_gian_tham_quan_trung_binh',
    ],
    tu_khoa_tieng_anh: ['tu_khoa_en', 'keywords_en'],
    tu_khoa_en: ['tu_khoa_tieng_anh', 'keywords_en'],
    co_panorama_360: ['has_panorama_360', 'has_360'],
    has_panorama_360: ['has_360', 'co_panorama_360'],
    co_audio_guide: 'has_audio_guide',
    has_audio_guide: 'co_audio_guide',
    doi_tuong_lien_quan: 'obj_lien_quan',
    obj_lien_quan: 'doi_tuong_lien_quan',
    tien_ich_lien_quan: 'amenity_lien_quan',
    amenity_lien_quan: 'tien_ich_lien_quan',
    muc_do_tin_cay: 'do_tin_cay',
    phien_ban_du_lieu: ['version_data', 'phien_ban_du_lieu'],
    version_data: 'phien_ban_du_lieu',
  },
  noi_dung_thuc_the: {
    lich_su: 'lich_su_hinh_thanh',
    gia_tri_noi_bat: 'gia_tri_noi_bat',
    gia_tri_du_lich: 'gia_tri_du_lich',
    truyen_thuyet: 'cau_chuyen_tom_tat',
    gia_tri_kien_truc: 'dac_diem_kien_truc',
    gia_tri_canh_quan: 'dac_diem_canh_quan',
    cau_chuyen_ke: 'mo_ta_chi_tiet',
    gia_tri_tam_linh: 'gia_tri_tam_linh',
    gia_tri_giao_duc: 'gia_tri_giao_duc',
    tu_khoa_tieng_anh: ['tu_khoa_en', 'keywords_en'],
    tu_khoa_en: ['tu_khoa_tieng_anh', 'keywords_en'],
  },
  chi_tiet_tien_ich: {
    thoi_gian_mo_cua: 'gio_hoat_dong',
    suc_chua: 'suc_chua_cong_suat',
    gia_ve_rieng: 'gia_ve',
    thoi_gian_tham_quan_trung_binh: [
      'thoi_gian_tham_quan_tb',
      'thoi_luong_tham_quan_trung_binh',
    ],
    thoi_gian_tham_quan_tb: [
      'thoi_luong_tham_quan_trung_binh',
      'thoi_gian_tham_quan_trung_binh',
    ],
    tiep_can_nguoi_khuyet_tat: 'tiep_can_khuyet_tat',
  },
  thuyet_minh: {
    noi_dung_thuyet_minh: 'noi_dung',
  },
  media: {
    co_panorama_360: 'has_360',
    has_panorama_360: ['has_360', 'co_panorama_360'],
    co_audio_guide: 'has_audio_guide',
    has_audio_guide: 'co_audio_guide',
  },
  nguon_tu_lieu: {
    nguon_thong_tin: 'tieu_de',
    version_data: 'phien_ban_du_lieu',
    phien_ban_du_lieu: ['version_data', 'phien_ban_du_lieu'],
  },
  hien_vat: {
    name: 'ten_hien_vat',
    name_en: 'ten_tieng_anh',
    tinh_trang_bao_quan: 'tinh_trang',
    '3d': 'mo_hinh_3d',
    model_3d: 'mo_hinh_3d',
    phien_du_lieu: 'version_data',
    phien_ban_du_lieu: 'version_data',
  },
  tien_ich: {
    name: 'ten_tien_ich',
    don_vi_van_hanh: 'don_vi_quan_ly',
    hotline_ho_tro: 'hotline',
    ghi_chu: 'mo_ta',
  },
  lich_su_phan_khu: {
    lich_su: 'lich_su_hinh_thanh',
  },
};

const MAX_EXCEL_BYTES = 20 * 1024 * 1024;
const MAX_EXCEL_ROWS = 10_000;
const MAX_EXCEL_COLUMNS = 300;
const MAX_EXCEL_SHEETS = 100;
const MAX_IMPORT_ERRORS = 100;
const EXCEL_COLUMN_MAPPING_SHEET = '_excel_column_mapping';

@Injectable()
export class TestService {
  private pool: Pool | undefined;

  async getTables(
    allowProduction = false,
    adminView = false,
  ): Promise<{ schema: string; tables: string[] }> {
    const schema = adminView ? 'public' : this.schemaName;
    const hiddenTables = adminView
      ? [...ADMIN_DATABASE_HIDDEN_TABLES]
      : [...HIDDEN_TABLES_FROM_DATABASE_UI];
    const sensitiveColumnsFilter = `AND NOT EXISTS (
           SELECT 1
           FROM information_schema.columns AS sensitive_column
           WHERE sensitive_column.table_schema = listed_table.table_schema
             AND sensitive_column.table_name = listed_table.table_name
             AND (
               sensitive_column.data_type = 'bytea'
               OR sensitive_column.column_name ~* '(password|token|secret|credential|private.?key|api.?key)'
             )
         )`;
    const result = await this.getPool(allowProduction).query<{
      tableName: string;
    }>(
      `SELECT listed_table.table_name AS "tableName"
       FROM information_schema.tables AS listed_table
       WHERE listed_table.table_schema = $1
         AND listed_table.table_type = 'BASE TABLE'
         AND listed_table.table_name <> ALL($2::text[])
         ${sensitiveColumnsFilter}
       ORDER BY listed_table.table_name`,
      [
        schema,
        hiddenTables,
      ],
    );

    return { schema, tables: result.rows.map(({ tableName }) => tableName) };
  }

  async getHandbooks(publishedOnly: boolean): Promise<Handbook[]> {
    const result = await this.getPool(true).query<Handbook>(
      `SELECT handbook.id, handbook.title,
              to_jsonb(handbook)->>'title_en' AS title_en,
              COALESCE(NULLIF(to_jsonb(handbook)->>'title_lo', ''),
                       to_jsonb(handbook)->>'title_lao') AS title_lo,
              handbook.description,
              to_jsonb(handbook)->>'description_en' AS description_en,
              COALESCE(NULLIF(to_jsonb(handbook)->>'description_lo', ''),
                       to_jsonb(handbook)->>'description_lao') AS description_lo,
              handbook.category,
              to_jsonb(handbook)->>'category_en' AS category_en,
              COALESCE(NULLIF(to_jsonb(handbook)->>'category_lo', ''),
                       to_jsonb(handbook)->>'category_lao') AS category_lo,
              handbook.file_name, handbook.file_size, handbook.is_published,
              handbook.display_order, handbook.created_at
       FROM ${this.qualifiedTable('cam_nang_dien_tu')} handbook
       ${publishedOnly ? 'WHERE handbook.is_published = TRUE' : ''}
       ORDER BY handbook.display_order, handbook.created_at DESC, handbook.id DESC`,
    );
    return result.rows;
  }

  async getHandbookFile(
    id: number,
    publishedOnly: boolean,
  ): Promise<HandbookFile> {
    const result = await this.getPool(true).query<HandbookFile>(
      `SELECT file_name, file_data
       FROM ${this.qualifiedTable('cam_nang_dien_tu')}
       WHERE id = $1 ${publishedOnly ? 'AND is_published = TRUE' : ''}`,
      [id],
    );
    const file = result.rows[0];
    if (!file) {
      throw new NotFoundException('Không tìm thấy cẩm nang đang hiển thị.');
    }
    return file;
  }

  async createHandbook(input: {
    title: string;
    titleEn: string | null;
    description: string | null;
    descriptionEn: string | null;
    category: string;
    categoryEn: string | null;
    fileName: string;
    fileData: Buffer;
    isPublished: boolean;
  }): Promise<Handbook> {
    const result = await this.getPool().query<Handbook>(
      `INSERT INTO ${this.qualifiedTable('cam_nang_dien_tu')}
         (title, title_en, description, description_en, category, category_en,
          file_name, file_size, file_data, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, title, title_en, description, description_en,
                 category, category_en, file_name, file_size,
                 is_published, display_order, created_at`,
      [
        input.title,
        input.titleEn,
        input.description,
        input.descriptionEn,
        input.category,
        input.categoryEn,
        input.fileName,
        input.fileData.length,
        input.fileData,
        input.isPublished,
      ],
    );
    return result.rows[0]!;
  }

  async updateHandbook(
    id: number,
    input: {
      title: string;
      titleEn: string | null;
      description: string | null;
      descriptionEn: string | null;
      category: string;
      categoryEn: string | null;
      isPublished: boolean;
    },
  ): Promise<Handbook> {
    const result = await this.getPool().query<Handbook>(
      `UPDATE ${this.qualifiedTable('cam_nang_dien_tu')}
       SET title = $2, title_en = $3,
           description = $4, description_en = $5,
           category = $6, category_en = $7, is_published = $8,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, title, title_en, description, description_en,
                 category, category_en, file_name, file_size,
                 is_published, display_order, created_at`,
      [
        id,
        input.title,
        input.titleEn,
        input.description,
        input.descriptionEn,
        input.category,
        input.categoryEn,
        input.isPublished,
      ],
    );
    const handbook = result.rows[0];
    if (!handbook) {
      throw new NotFoundException('Không tìm thấy cẩm nang cần cập nhật.');
    }
    return handbook;
  }

  async deleteHandbook(id: number): Promise<{ deleted: true }> {
    const result = await this.getPool().query(
      `DELETE FROM ${this.qualifiedTable('cam_nang_dien_tu')} WHERE id = $1`,
      [id],
    );
    if (result.rowCount === 0) {
      throw new NotFoundException('Không tìm thấy cẩm nang cần xóa.');
    }
    return { deleted: true };
  }

  async getRows(
    tableName: string,
    search: string,
    page: number,
    allowProduction = false,
    adminView = false,
    language: DatabaseLanguage = 'vi',
  ): Promise<TableRowsPage> {
    const table = await this.getTable(tableName, allowProduction, adminView);
    const primaryKey = table.columns
      .filter((column) => column.isPrimaryKey)
      .map((column) => column.columnName);
    const columns = adminView
      ? this.getLocalizedColumns(table.columns, language)
      : table.columns;
    const params: unknown[] = [];
    let where = '';
    const term = search.trim();

    if (term) {
      params.push(`%${term}%`);
      const searchConditions = columns.map(
        ({ columnName }) =>
          `${this.quoteIdentifier(columnName)}::text ILIKE $1`,
      );
      where = `WHERE (${searchConditions.join(' OR ')})`;
    }

    const qualifiedTable = this.qualifiedTable(
      table.tableName,
      table.schemaName,
    );
    const pool = this.getPool(allowProduction);
    const offset = (page - 1) * PAGE_SIZE;
    const selectColumns = columns
      .map(({ columnName }) => this.quoteIdentifier(columnName))
      .join(', ');
    let totalAlias = '__admin_total';
    while (columns.some(({ columnName }) => columnName === totalAlias)) {
      totalAlias += '_';
    }
    const rowsResult = await pool.query<JsonRecord>(
      `SELECT ${selectColumns}, COUNT(*) OVER()::text AS ${this.quoteIdentifier(totalAlias)}
       FROM ${qualifiedTable} ${where}
       ORDER BY ${
         columns
           .filter((column) => column.isPrimaryKey)
           .map(({ columnName }) => this.quoteIdentifier(columnName))
           .join(', ') || '1'
       }
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, PAGE_SIZE, offset],
    );
    let total = Number(rowsResult.rows[0]?.[totalAlias] ?? 0);
    if (rowsResult.rows.length === 0) {
      const countResult = await pool.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ${qualifiedTable} ${where}`,
        params,
      );
      total = Number(countResult.rows[0]?.count ?? 0);
    }
    const rows = rowsResult.rows.map((row) => {
      const visibleRow = { ...row };
      delete visibleRow[totalAlias];
      return visibleRow;
    });

    return {
      table: table.tableName,
      schema: table.schemaName,
      columns,
      primaryKey,
      rows,
      total,
      page,
      pageSize: PAGE_SIZE,
    };
  }

  async getRow(
    tableName: string,
    input: unknown,
    allowProduction = false,
    adminView = false,
  ): Promise<EditableTableRow> {
    const table = await this.getTable(tableName, allowProduction, adminView);
    const primaryKey = this.requirePrimaryKey(table);
    const body = this.readBody(input);
    const key = this.readKey(body.key, primaryKey);
    const where = this.keyCondition(primaryKey, key, 1);
    const columns = table.columns
      .map(({ columnName }) => this.quoteIdentifier(columnName))
      .join(', ');
    const result = await this.getPool(allowProduction).query<JsonRecord>(
      `SELECT ${columns}
       FROM ${this.qualifiedTable(table.tableName, table.schemaName)}
       WHERE ${where.sql}`,
      where.values,
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Không tìm thấy bản ghi cần cập nhật.');
    }

    return {
      columns: table.columns,
      columnsByLanguage: {
        vi: this.getLocalizedColumns(table.columns, 'vi'),
        en: this.getLocalizedColumns(table.columns, 'en'),
        lo: this.getLocalizedColumns(table.columns, 'lo'),
      },
      primaryKey,
      row,
    };
  }

  async getAdminTourismRows(
    category: 'destinations' | 'festivals' | 'best-times',
    search: string,
    page: number,
    parentId?: number,
  ): Promise<AdminTourismPage> {
    const tableName =
      category === 'festivals' ? 'vhttdl_le_hoi' : 'thuc_the_diem_den';
    const searchableColumns =
      category === 'festivals'
        ? ['id', 'ten_le_hoi', 'ten_xa_phuong', 'dia_diem', 'noi_dung_chinh']
        : category === 'best-times'
          ? [
              'id',
              'ten_tieng_viet',
              'thoi_diem_tham_quan_dep_nhat',
              'mo_ta_thoi_diem_tham_quan',
              'diem_chup_anh_dep',
              'hoat_dong_theo_mua',
              'luu_y_thoi_tiet',
            ]
          : [
              'id',
              'ma_thuc_the',
              'ten_tieng_viet',
              'loai_thuc_the',
              'dia_chi_hien_hanh',
            ];
    const selectedColumns =
      category === 'festivals'
        ? [
            'id',
            'ten_le_hoi',
            'ten_xa_phuong',
            'dia_diem',
            'tu_ngay',
            'den_ngay',
            'quy_mo',
            'noi_dung_chinh',
            'trang_thai',
          ]
        : category === 'best-times'
          ? [
              'id',
              'ten_tieng_viet',
              'thoi_diem_tham_quan_dep_nhat',
              'mo_ta_thoi_diem_tham_quan',
              'diem_chup_anh_dep',
              'hoat_dong_theo_mua',
              'luu_y_thoi_tiet',
              'trang_thai',
            ]
          : [
              'id',
              'ten_tieng_viet',
              'loai_thuc_the',
              'cap_xep_hang',
              'dia_chi_hien_hanh',
              'trang_thai',
              'ma_thuc_the',
              'ma_cha',
            ];
    const term = search.trim();
    let queryParams: unknown[] = [];
    const whereConditions: string[] = [];

    const qualifiedTable = this.qualifiedTable(tableName, 'public');
    const pool = this.getPool(true);
    const offset = (page - 1) * PAGE_SIZE;
    const selectedColumnsSql = selectedColumns
      .map((column) => this.quoteIdentifier(column))
      .join(', ');
    let parent: JsonRecord | null = null;
    let sourceSql =
      category === 'destinations'
        ? `${qualifiedTable} AS destination`
        : qualifiedTable;
    if (category === 'destinations' && parentId !== undefined) {
      const parentResult = await pool.query<JsonRecord>(
        `SELECT ${selectedColumnsSql}
         FROM ${qualifiedTable}
         WHERE "id" = $1`,
        [parentId],
      );
      parent = parentResult.rows[0] ?? null;
      if (!parent) {
        throw new NotFoundException('Không tìm thấy điểm đến cha.');
      }
      sourceSql = `(
        WITH RECURSIVE destination_tree(id, code, depth, path) AS (
          SELECT "id", "ma_thuc_the", 0, ARRAY["id"]
          FROM ${qualifiedTable}
          WHERE "id" = $1
          UNION ALL
          SELECT child."id", child."ma_thuc_the", parent.depth + 1,
                 parent.path || child."id"
          FROM ${qualifiedTable} AS child
          JOIN destination_tree AS parent
            ON child."ma_cha" = parent.code
          WHERE NOT child."id" = ANY(parent.path)
        )
        SELECT destination.*
        FROM destination_tree AS tree
        JOIN ${qualifiedTable} AS destination ON destination."id" = tree.id
      ) AS destination`;
      queryParams = [parentId];
    }
    if (category === 'destinations' && parentId === undefined) {
      whereConditions.push(
        '(destination."ma_cha" IS NULL OR destination."ma_cha" = destination."ma_thuc_the")',
      );
    }
    if (term) {
      queryParams.push(`%${term}%`);
      const searchParameter = queryParams.length;
      whereConditions.push(`(${searchableColumns
        .map(
          (column) =>
            `${this.quoteIdentifier(column)}::text ILIKE $${searchParameter}`,
        )
        .join(' OR ')})`);
    }
    const where =
      whereConditions.length > 0
        ? `WHERE ${whereConditions.join(' AND ')}`
        : '';
    const childCountSql =
      category === 'destinations'
        ? `, (SELECT COUNT(*)::int
             FROM ${qualifiedTable} AS child
             WHERE child."ma_cha" = ${
               parentId === undefined
                 ? 'destination."ma_thuc_the"'
                 : 'destination."ma_thuc_the"'
             }) AS "childCount"`
        : '';
    const parentIdSql =
      category === 'destinations'
        ? `, (SELECT parent."id"
             FROM ${qualifiedTable} AS parent
             WHERE parent."ma_thuc_the" = ${
               parentId === undefined
                 ? 'destination."ma_cha"'
                 : 'destination."ma_cha"'
             }
             LIMIT 1) AS "parentId"`
        : '';
    const selectedSourceColumnsSql =
      parentId === undefined
        ? selectedColumnsSql
        : selectedColumns
            .map((column) => `destination.${this.quoteIdentifier(column)}`)
            .join(', ');
    const rowsResult = await pool.query<JsonRecord>(
      `SELECT ${selectedSourceColumnsSql}${childCountSql}${parentIdSql}, COUNT(*) OVER()::text AS "__admin_total"
       FROM ${sourceSql} ${where}
       ORDER BY ${
         category === 'festivals'
           ? '"tu_ngay" NULLS LAST, "id"'
           : '"thu_tu_hien_thi" NULLS LAST, "id"'
       }
       LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`,
      [...queryParams, PAGE_SIZE, offset],
    );
    let total = Number(rowsResult.rows[0]?.__admin_total ?? 0);
    if (rowsResult.rows.length === 0) {
      const countResult = await pool.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ${sourceSql} ${where}`,
        queryParams,
      );
      total = Number(countResult.rows[0]?.count ?? 0);
    }
    const rows = rowsResult.rows.map((row) => {
      const visibleRow = { ...row };
      delete visibleRow.__admin_total;
      return visibleRow;
    });

    return { category, rows, parent, total, page, pageSize: PAGE_SIZE };
  }

  async getAdminExcelTable(
    tableName: string,
    includeRows: boolean,
  ): Promise<{ columns: ColumnMetadata[]; rows: JsonRecord[] }> {
    const table = await this.getTable(tableName, true, true);
    if (!includeRows) return { columns: table.columns, rows: [] };

    const selectedColumns = table.columns
      .map(({ columnName }) => this.quoteIdentifier(columnName))
      .join(', ');
    const primaryKeyColumns = table.columns
      .filter((column) => column.isPrimaryKey)
      .map(({ columnName }) => this.quoteIdentifier(columnName));
    const result = await this.getPool(true).query<JsonRecord>(
      `SELECT ${selectedColumns}
       FROM ${this.qualifiedTable(table.tableName, table.schemaName)}
       ORDER BY ${primaryKeyColumns.join(', ') || '1'}`,
    );
    return { columns: table.columns, rows: result.rows };
  }

  async updateAdminDestinationBestTime(
    id: number,
    input: unknown,
  ): Promise<JsonRecord> {
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    if (
      typeof input !== 'object' ||
      input === null ||
      Array.isArray(input) ||
      !Object.hasOwn(input, 'bestTime')
    ) {
      throw new BadRequestException('Gợi ý mùa tham quan không hợp lệ.');
    }

    const body = input as Record<string, unknown>;
    const editableFields = [
      ['bestTime', 'thoi_diem_tham_quan_dep_nhat', true],
      ['description', 'mo_ta_thoi_diem_tham_quan', false],
      ['photoSpots', 'diem_chup_anh_dep', false],
      ['seasonalActivities', 'hoat_dong_theo_mua', false],
      ['weatherNotes', 'luu_y_thoi_tiet', false],
    ] as const;
    const assignments: string[] = [];
    const values: unknown[] = [id];
    for (const [key, column, required] of editableFields) {
      if (!Object.hasOwn(body, key)) continue;
      const value = body[key];
      if (
        typeof value !== 'string' ||
        value.trim().length > 4000 ||
        (required && !value.trim())
      ) {
        throw new BadRequestException(
          required
            ? 'Thời điểm tham quan phải có nội dung và không quá 4000 ký tự.'
            : 'Nội dung mùa tham quan không hợp lệ hoặc vượt quá 4000 ký tự.',
        );
      }
      values.push(value.trim() || null);
      assignments.push(
        `${this.quoteIdentifier(column)} = $${values.length}`,
      );
    }
    if (!assignments.length) {
      throw new BadRequestException(
        'Hãy nhập ít nhất một nội dung mùa tham quan.',
      );
    }
    const result = await this.getPool(true).query<JsonRecord>(
      `UPDATE ${this.qualifiedTable('thuc_the_diem_den', 'public')}
       SET ${assignments.join(', ')}
       WHERE "id" = $1
       RETURNING "id", "ten_tieng_viet", "thoi_diem_tham_quan_dep_nhat",
                 "mo_ta_thoi_diem_tham_quan", "diem_chup_anh_dep",
                 "hoat_dong_theo_mua", "luu_y_thoi_tiet"`,
      values,
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Không tìm thấy địa điểm cần cập nhật.');
    }
    return row;
  }

  async deleteAdminDestinationBestTime(id: number): Promise<{ deleted: true }> {
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    const result = await this.getPool(true).query(
      `UPDATE ${this.qualifiedTable('thuc_the_diem_den', 'public')}
       SET "thoi_diem_tham_quan_dep_nhat" = NULL,
           "thoi_diem_tham_quan_dep_nhat_en" = NULL,
           "mo_ta_thoi_diem_tham_quan" = NULL,
           "mo_ta_thoi_diem_tham_quan_en" = NULL,
           "diem_chup_anh_dep" = NULL,
           "diem_chup_anh_dep_en" = NULL,
           "hoat_dong_theo_mua" = NULL,
           "hoat_dong_theo_mua_en" = NULL,
           "luu_y_thoi_tiet" = NULL,
           "luu_y_thoi_tiet_en" = NULL
       WHERE "id" = $1
         AND (
           NULLIF(BTRIM("thoi_diem_tham_quan_dep_nhat"), '') IS NOT NULL
           OR NULLIF(BTRIM("mo_ta_thoi_diem_tham_quan"), '') IS NOT NULL
           OR NULLIF(BTRIM("diem_chup_anh_dep"), '') IS NOT NULL
           OR NULLIF(BTRIM("hoat_dong_theo_mua"), '') IS NOT NULL
           OR NULLIF(BTRIM("luu_y_thoi_tiet"), '') IS NOT NULL
           OR NULLIF(BTRIM("thoi_diem_tham_quan_dep_nhat_en"), '') IS NOT NULL
           OR NULLIF(BTRIM("mo_ta_thoi_diem_tham_quan_en"), '') IS NOT NULL
           OR NULLIF(BTRIM("diem_chup_anh_dep_en"), '') IS NOT NULL
           OR NULLIF(BTRIM("hoat_dong_theo_mua_en"), '') IS NOT NULL
           OR NULLIF(BTRIM("luu_y_thoi_tiet_en"), '') IS NOT NULL
         )
       RETURNING "id"`,
      [id],
    );
    if (result.rowCount === 0) {
      throw new NotFoundException(
        'Không tìm thấy gợi ý mùa tham quan cần xóa.',
      );
    }
    return { deleted: true };
  }

  async getLibrary(
    search: string,
    category: string,
    page: number,
  ): Promise<DigitalLibraryPage> {
    const params: unknown[] = [];
    const conditions = ['r.active'];
    const term = search.trim();

    if (term) {
      params.push(`%${term}%`);
      conditions.push(
        `(
          r.code ILIKE $${params.length}
          OR r.name ILIKE $${params.length}
          OR COALESCE(r."englishName", '') ILIKE $${params.length}
          OR COALESCE(r.address, '') ILIKE $${params.length}
          OR COALESCE(r.summary, '') ILIKE $${params.length}
          OR r.category ILIKE $${params.length}
          OR COALESCE(r."eventDates", '') ILIKE $${params.length}
        )`,
      );
    }

    if (category) {
      params.push(category);
      conditions.push(`r.category = $${params.length}`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const libraryCte = `WITH library_records AS (
      SELECT
        e.id,
        e.ma_thuc_the AS code,
        e.ten_tieng_viet AS name,
        e.ten_tieng_anh AS "englishName",
        parent.ten_tieng_viet AS "parentName",
        e.loai_thuc_the AS category,
        e.cap_do AS level,
        COALESCE(cover.duong_dan_file, e.logo) AS "imageUrl",
        e.dia_chi_hien_hanh AS address,
        e.vi_do::text AS latitude,
        e.kinh_do::text AS longitude,
        e.mo_ta_chung AS summary,
        e.lich_su AS history,
        e.gia_tri_noi_bat AS highlight,
        e.thoi_diem_tham_quan_dep_nhat AS "bestTime",
        NULL::text AS "eventDates",
        COALESCE(e.trang_thai, TRUE) AS active
      FROM ${this.qualifiedTable('thuc_the_diem_den')} e
      LEFT JOIN ${this.qualifiedTable('thuc_the_diem_den')} parent
        ON parent.ma_thuc_the = e.ma_cha
      LEFT JOIN LATERAL (
        SELECT m.duong_dan_file
        FROM ${this.qualifiedTable('media')} m
        WHERE m.ma_thuc_the = e.id::text
          AND m.doi_tuong_loai = 'thuc_the_diem_den'
          AND COALESCE(m.trang_thai, TRUE)
          AND m.loai_media = 'image'
        ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
        LIMIT 1
      ) cover ON TRUE

      UNION ALL

      SELECT
        h.id::integer AS id,
        'API-VHTTDL-LH-' || h.id::text AS code,
        h.ten_le_hoi::text AS name,
        NULL::text AS "englishName",
        NULL::text AS "parentName",
        'Lễ hội'::text AS category,
        'Hồ sơ lễ hội'::text AS level,
        COALESCE(cover.duong_dan_file, h.logo) AS "imageUrl",
        COALESCE(h.dia_diem, h.ten_xa_phuong)::text AS address,
        h.vi_do::text AS latitude,
        h.kinh_do::text AS longitude,
        h.noi_dung_chinh AS summary,
        NULL::text AS history,
        NULL::text AS highlight,
        NULL::text AS "bestTime",
        CASE
          WHEN h.tu_ngay IS NULL AND h.den_ngay IS NULL THEN NULL
          WHEN h.tu_ngay IS NULL THEN to_char(h.den_ngay, 'DD/MM/YYYY')
          WHEN h.den_ngay IS NULL THEN to_char(h.tu_ngay, 'DD/MM/YYYY')
          WHEN h.tu_ngay::date = h.den_ngay::date
            THEN to_char(h.tu_ngay, 'DD/MM/YYYY')
          ELSE to_char(h.tu_ngay, 'DD/MM/YYYY') || ' - ' ||
               to_char(h.den_ngay, 'DD/MM/YYYY')
        END AS "eventDates",
        TRUE AS active
      FROM ${this.qualifiedTable('vhttdl_le_hoi')} h
      LEFT JOIN LATERAL (
        SELECT COALESCE(m.thumbnail, m.duong_dan_file) AS duong_dan_file
        FROM ${this.qualifiedTable('media')} m
        WHERE m.ma_thuc_the = h.id::text
          AND m.doi_tuong_loai = 'vhttdl_le_hoi'
          AND m.loai_media = 'image'
          AND COALESCE(m.trang_thai, TRUE)
        ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
        LIMIT 1
      ) cover ON TRUE

      UNION ALL

      SELECT
        e.id::integer AS id,
        'API-VHTTDL-SK-' || e.id::text AS code,
        e.ten_su_kien::text AS name,
        NULL::text AS "englishName",
        NULL::text AS "parentName",
        'Sự kiện văn hóa'::text AS category,
        'Hồ sơ sự kiện'::text AS level,
        COALESCE(cover.duong_dan_file, e.logo) AS "imageUrl",
        COALESCE(e.dia_diem, e.ten_xa_phuong)::text AS address,
        e.vi_do::text AS latitude,
        e.kinh_do::text AS longitude,
        e.noi_dung AS summary,
        NULL::text AS history,
        NULL::text AS highlight,
        NULL::text AS "bestTime",
        CASE
          WHEN e.tu_ngay IS NULL AND e.den_ngay IS NULL THEN NULL
          WHEN e.tu_ngay IS NULL THEN to_char(e.den_ngay, 'DD/MM/YYYY')
          WHEN e.den_ngay IS NULL THEN to_char(e.tu_ngay, 'DD/MM/YYYY')
          WHEN e.tu_ngay::date = e.den_ngay::date
            THEN to_char(e.tu_ngay, 'DD/MM/YYYY')
          ELSE to_char(e.tu_ngay, 'DD/MM/YYYY') || ' - ' ||
               to_char(e.den_ngay, 'DD/MM/YYYY')
        END AS "eventDates",
        TRUE AS active
      FROM ${this.qualifiedTable('vhttdl_su_kien_van_hoa')} e
      LEFT JOIN LATERAL (
        SELECT COALESCE(m.thumbnail, m.duong_dan_file) AS duong_dan_file
        FROM ${this.qualifiedTable('media')} m
        WHERE m.ma_thuc_the = e.id::text
          AND m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'
          AND m.loai_media = 'image'
          AND COALESCE(m.trang_thai, TRUE)
        ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
        LIMIT 1
      ) cover ON TRUE
    )`;
    const pool = this.getPool();
    const countResult = await pool.query<{ count: string }>(
      `${libraryCte}
       SELECT COUNT(*)::text AS count
       FROM library_records r
       ${where}`,
      params,
    );
    const offset = (page - 1) * LIBRARY_PAGE_SIZE;
    const entriesResult = await pool.query<LibraryEntry>(
      `${libraryCte}
       SELECT
         r.id,
         r.code,
         r.name,
         r."englishName",
         r."parentName",
         r.category,
         r.level,
         r."imageUrl",
         r.address,
         r.latitude,
         r.longitude,
         r.summary,
         r.history,
         r.highlight,
         r."bestTime",
         r."eventDates"
       FROM library_records r
       ${where}
       ORDER BY r.name, r.id, r.category
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, LIBRARY_PAGE_SIZE, offset],
    );
    const categoriesResult = await pool.query<{
      value: string;
      count: string;
    }>(
      `${libraryCte}
       SELECT r.category AS value, COUNT(*)::text AS count
       FROM library_records r
       WHERE r.active
       GROUP BY r.category
       ORDER BY COUNT(*) DESC, r.category`,
    );

    return {
      entries: entriesResult.rows,
      categories: categoriesResult.rows.map(({ value, count }) => ({
        value,
        count: Number(count),
      })),
      total: Number(countResult.rows[0]?.count ?? 0),
      page,
      pageSize: LIBRARY_PAGE_SIZE,
    };
  }

  async createRow(
    tableName: string,
    input: unknown,
    allowProduction = false,
    adminView = false,
  ): Promise<JsonRecord> {
    const table = await this.getTable(tableName, allowProduction, adminView);
    const body = this.readBody(input);
    const values = this.readValues(body.values, table.columns, false);
    const entries = Object.entries(values);
    const qualifiedTable = this.qualifiedTable(
      table.tableName,
      table.schemaName,
    );
    const returningColumns = table.columns
      .map(({ columnName }) => this.quoteIdentifier(columnName))
      .join(', ');

    if (entries.length === 0) {
      const result = await this.getPool(allowProduction).query<JsonRecord>(
        `INSERT INTO ${qualifiedTable} DEFAULT VALUES RETURNING ${returningColumns}`,
      );
      return result.rows[0];
    }

    const columnNames = entries.map(([name]) => this.quoteIdentifier(name));
    const placeholders = entries.map((_, index) => `$${index + 1}`);
    const result = await this.getPool(allowProduction).query<JsonRecord>(
      `INSERT INTO ${qualifiedTable} (${columnNames.join(', ')})
       VALUES (${placeholders.join(', ')}) RETURNING ${returningColumns}`,
      entries.map(([, value]) => value),
    );

    return result.rows[0];
  }

  async updateRow(
    tableName: string,
    input: unknown,
    allowProduction = false,
    adminView = false,
  ): Promise<JsonRecord> {
    const table = await this.getTable(tableName, allowProduction, adminView);
    const primaryKey = this.requirePrimaryKey(table);
    const body = this.readBody(input);
    const key = this.readKey(body.key, primaryKey);
    const values = this.readValues(body.values, table.columns, true);
    const entries = Object.entries(values);
    if (entries.length === 0) {
      throw new BadRequestException(
        'Hãy nhập ít nhất một trường cần cập nhật.',
      );
    }

    const params = entries.map(([, value]) => value);
    const assignments = entries.map(
      ([name], index) => `${this.quoteIdentifier(name)} = $${index + 1}`,
    );
    const where = this.keyCondition(primaryKey, key, params.length + 1);
    const returningColumns = table.columns
      .map(({ columnName }) => this.quoteIdentifier(columnName))
      .join(', ');
    const result = await this.getPool(allowProduction).query<JsonRecord>(
      `UPDATE ${this.qualifiedTable(table.tableName, table.schemaName)}
       SET ${assignments.join(', ')} WHERE ${where.sql} RETURNING ${returningColumns}`,
      [...params, ...where.values],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Không tìm thấy bản ghi cần cập nhật.');
    }
    return row;
  }

  async deleteRow(
    tableName: string,
    input: unknown,
    allowProduction = false,
    adminView = false,
  ): Promise<{ deleted: true }> {
    const table = await this.getTable(tableName, allowProduction, adminView);
    const primaryKey = this.requirePrimaryKey(table);
    const body = this.readBody(input);
    const key = this.readKey(body.key, primaryKey);
    const where = this.keyCondition(primaryKey, key, 1);
    const mediaFile =
      table.tableName === 'media'
        ? await this.getPool(allowProduction).query<{
            duong_dan_file: string | null;
          }>(
            `SELECT duong_dan_file FROM ${this.qualifiedTable('media')}
             WHERE ${where.sql}`,
            where.values,
          )
        : null;
    const result = await this.getPool(allowProduction).query(
      `DELETE FROM ${this.qualifiedTable(table.tableName, table.schemaName)}
       WHERE ${where.sql}`,
      where.values,
    );
    if (result.rowCount === 0) {
      throw new NotFoundException('Không tìm thấy bản ghi cần xóa.');
    }
    const imagePath = mediaFile?.rows[0]?.duong_dan_file;
    if (imagePath) await this.removeStoredMediaImage(imagePath);
    return { deleted: true };
  }

  async importExcel(
    buffer: Buffer,
    allowProduction = false,
    adminView = false,
    tourismImportMode: TourismExcelImportMode | null = null,
  ): Promise<ExcelImportResult> {
    if (tourismImportMode && !adminView) {
      throw new BadRequestException(
        'Chế độ nhập Excel du lịch chỉ dành cho quản trị viên.',
      );
    }
    const prepared = await this.prepareExcelImport(
      buffer,
      allowProduction,
      adminView,
    );
    if (prepared.errors.length > 0) {
      throw new BadRequestException(
        this.toImportError(prepared, prepared.errors),
      );
    }
    if (prepared.totalRows === 0) {
      if (prepared.warnings.length > 0) {
        return this.toImportResult(prepared);
      }
      throw new BadRequestException(
        this.toImportError(prepared, [
          'Không tìm thấy dòng dữ liệu nào để nhập.',
        ]),
      );
    }

    const client = await this.getPool(allowProduction).connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL statement_timeout = '30s'");
      const destinationCounts = tourismImportMode
        ? await this.prepareTourismImportMode(
            client,
            prepared,
            tourismImportMode,
          )
        : null;
      await this.insertPreparedRows(
        client,
        prepared,
        tourismImportMode !== 'add',
      );
      await this.syncImportSequences(client, prepared);
      await client.query('COMMIT');
      const result = this.toImportResult(prepared);
      return destinationCounts ? { ...result, ...destinationCounts } : result;
    } catch (error) {
      await client.query('ROLLBACK');
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException({
        message: this.formatImportError(error),
        errors: [this.formatImportError(error)],
        ...this.toImportResult(prepared),
      });
    } finally {
      client.release();
    }
  }

  private getLocalizedColumns(
    columns: ColumnMetadata[],
    language: DatabaseLanguage,
  ): ColumnMetadata[] {
    const columnNames = new Set(
      columns.map(({ columnName }) => columnName.toLocaleLowerCase('en-US')),
    );
    return columns.filter((column) => {
      if (column.isPrimaryKey) return true;
      const localizedLanguage = this.getColumnLanguage(column.columnName);
      if (localizedLanguage) return localizedLanguage === language;
      const name = column.columnName.toLocaleLowerCase('en-US');
      const counterparts: Record<DatabaseLanguage, string[]> = {
        vi: [
          `${name}_vi`,
          `${name}_vn`,
          `${name}_vietnamese`,
          `${name}_tieng_viet`,
          `${name}vi`,
          `${name}vn`,
        ],
        en: [
          `${name}_en`,
          `${name}_english`,
          `${name}_tieng_anh`,
          `${name}en`,
          `${name}english`,
        ],
        lo: [
          `${name}_lo`,
          `${name}_lao`,
          `${name}_tieng_lao`,
          `${name}lo`,
          `${name}lao`,
        ],
      };
      return !counterparts[language].some((candidate) =>
        columnNames.has(candidate),
      );
    });
  }

  private getColumnLanguage(columnName: string): DatabaseLanguage | null {
    const name = columnName.toLocaleLowerCase('en-US');
    if (
      /(?:_en(?:_|$)|_english(?:_|$)|english|tieng_anh)/u.test(name) ||
      /[a-z]En$/u.test(columnName)
    ) {
      return 'en';
    }
    if (
      /(?:_lo(?:_|$)|_lao(?:_|$)|lao|tieng_lao)/u.test(name) ||
      /[a-z](?:Lo|Lao)$/u.test(columnName)
    ) {
      return 'lo';
    }
    if (
      /(?:_vi(?:_|$)|_vn(?:_|$)|_vietnamese(?:_|$)|vietnamese|tieng_viet)/u.test(
        name,
      ) ||
      /[a-z](?:Vi|Vn)$/u.test(columnName)
    ) {
      return 'vi';
    }
    return null;
  }

  private async getTable(
    tableName: string,
    allowProduction = false,
    adminView = false,
  ): Promise<TableMetadata> {
    const hiddenTables = adminView
      ? ADMIN_DATABASE_HIDDEN_TABLES
      : HIDDEN_TABLES_FROM_DATABASE_UI;
    if (hiddenTables.includes(tableName)) {
      throw new NotFoundException(
        'Không tìm thấy bảng trong danh sách được phép quản lý.',
      );
    }
    const adminTableFilter = `AND c.table_name <> ALL($3::text[])
         AND EXISTS (
           SELECT 1
           FROM information_schema.tables AS listed_table
           WHERE listed_table.table_schema = c.table_schema
             AND listed_table.table_name = c.table_name
             AND listed_table.table_type = 'BASE TABLE'
         )
         AND NOT EXISTS (
           SELECT 1
           FROM information_schema.columns AS sensitive_column
           WHERE sensitive_column.table_schema = c.table_schema
             AND sensitive_column.table_name = c.table_name
             AND (
               sensitive_column.data_type = 'bytea'
               OR sensitive_column.column_name ~* '(password|token|secret|credential|private.?key|api.?key)'
             )
         )`;
    const schemaName = adminView ? 'public' : this.schemaName;
    const values = [schemaName, tableName, hiddenTables];
    const result = await this.getPool(allowProduction).query<ColumnMetadata>(
      `SELECT
         c.column_name AS "columnName",
         c.data_type AS "dataType",
         c.udt_name AS "udtName",
         c.is_nullable AS "isNullable",
         c.column_default AS "columnDefault",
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
         ${adminTableFilter}
       ORDER BY c.ordinal_position`,
      values,
    );

    if (result.rows.length === 0) {
      throw new NotFoundException(
        `Không tìm thấy bảng "${tableName}" trong schema.`,
      );
    }

    return { tableName, schemaName, columns: result.rows };
  }

  private async removeStoredMediaImage(path: string): Promise<void> {
    const match =
      /^\/uploads\/media\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(?:jpg|png|webp))$/u.exec(
        path,
      );
    if (!match?.[1]) return;

    try {
      await unlink(join(this.getMediaUploadDirectory(), match[1]));
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }

  private getMediaUploadDirectory(): string {
    return join(
      dirname(fileURLToPath(import.meta.url)),
      '..',
      'public',
      'uploads',
      'media',
    );
  }

  private async prepareExcelImport(
    buffer: Buffer,
    allowProduction = false,
    adminView = false,
  ): Promise<PreparedWorkbook> {
    if (!allowProduction) this.ensureTestMode();
    if (buffer.length === 0 || buffer.length > MAX_EXCEL_BYTES) {
      return {
        sheets: [],
        foreignKeys: [],
        totalRows: 0,
        errors: ['File Excel trống hoặc vượt quá giới hạn 20 MB.'],
        warnings: [],
      };
    }

    const workbook = new ExcelJS.Workbook();
    try {
      const arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ) as ArrayBuffer;
      await workbook.xlsx.load(arrayBuffer);
    } catch {
      return {
        sheets: [],
        foreignKeys: [],
        totalRows: 0,
        errors: ['Không đọc được file. Hãy chọn một file Excel .xlsx hợp lệ.'],
        warnings: [],
      };
    }

    if (workbook.worksheets.length === 0) {
      return {
        sheets: [],
        foreignKeys: [],
        totalRows: 0,
        errors: ['File Excel phải có ít nhất một sheet dữ liệu.'],
        warnings: [],
      };
    }
    if (workbook.worksheets.length > MAX_EXCEL_SHEETS) {
      return {
        sheets: [],
        foreignKeys: [],
        totalRows: 0,
        errors: [`File vượt quá giới hạn ${MAX_EXCEL_SHEETS} sheet.`],
        warnings: [],
      };
    }

    const columnMappingsByWorksheet = new Map<
      string,
      Map<number, string>
    >();
    const columnMappingWorksheet = workbook.getWorksheet(
      EXCEL_COLUMN_MAPPING_SHEET,
    );
    if (columnMappingWorksheet?.state === 'veryHidden') {
      columnMappingWorksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const worksheetName = row.getCell(1).value;
        const columnNumber = row.getCell(2).value;
        const columnName = row.getCell(3).value;
        if (
          typeof worksheetName !== 'string' ||
          !workbook.getWorksheet(worksheetName) ||
          typeof columnNumber !== 'number' ||
          !Number.isSafeInteger(columnNumber) ||
          columnNumber < 1 ||
          columnNumber > MAX_EXCEL_COLUMNS ||
          typeof columnName !== 'string' ||
          !/^[a-z][a-z0-9_]*$/iu.test(columnName)
        ) {
          return;
        }
        const mappings =
          columnMappingsByWorksheet.get(worksheetName) ??
          new Map<number, string>();
        mappings.set(columnNumber, columnName);
        columnMappingsByWorksheet.set(worksheetName, mappings);
      });
    }

    const schemaName = adminView ? 'public' : this.schemaName;
    const { tables: knownTables } = await this.getTables(
      allowProduction,
      adminView,
    );
    const columnResult = await this.getPool(allowProduction).query<
      ColumnMetadata & { tableName: string }
    >(
      `SELECT
         c.table_name AS "tableName",
         c.column_name AS "columnName",
         c.data_type AS "dataType",
         c.udt_name AS "udtName",
         c.is_nullable AS "isNullable",
         c.column_default AS "columnDefault",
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
       WHERE c.table_schema = $1 AND c.table_name = ANY($2::text[])
       ORDER BY c.table_name, c.ordinal_position`,
      [schemaName, knownTables],
    );
    const tablesByName = new Map<string, TableMetadata>();
    for (const { tableName, ...column } of columnResult.rows) {
      const table = tablesByName.get(tableName) ?? {
        tableName,
        schemaName,
        columns: [],
      };
      table.columns.push(column);
      tablesByName.set(tableName, table);
    }

    const foreignKeyResult = await this.getPool(allowProduction).query<ImportForeignKey>(
      `SELECT
         con.conname AS "constraintName",
         child.relname AS "childTable",
         child_column.attname AS "childColumn",
         parent.relname AS "parentTable",
         parent_column.attname AS "parentColumn"
       FROM pg_constraint con
       JOIN pg_class child ON child.oid = con.conrelid
       JOIN pg_namespace child_schema ON child_schema.oid = child.relnamespace
       JOIN pg_class parent ON parent.oid = con.confrelid
       JOIN pg_namespace parent_schema ON parent_schema.oid = parent.relnamespace
       JOIN LATERAL unnest(con.conkey) WITH ORDINALITY AS child_key(attnum, key_order)
         ON TRUE
       JOIN LATERAL unnest(con.confkey) WITH ORDINALITY AS parent_key(attnum, key_order)
         ON parent_key.key_order = child_key.key_order
       JOIN pg_attribute child_column
         ON child_column.attrelid = child.oid AND child_column.attnum = child_key.attnum
       JOIN pg_attribute parent_column
         ON parent_column.attrelid = parent.oid AND parent_column.attnum = parent_key.attnum
       WHERE con.contype = 'f'
         AND child_schema.nspname = $1
         AND parent_schema.nspname = $1`,
      [schemaName],
    );
    const foreignKeys = this.addInferredImportForeignKeys(
      foreignKeyResult.rows,
      tablesByName,
    );
    const tableColumns = new Map<string, Set<string>>();
    for (const [tableName, table] of tablesByName) {
      tableColumns.set(
        tableName,
        new Set(
          table.columns.map((column) =>
            this.normalizeImportHeader(column.columnName),
          ),
        ),
      );
    }

    const sheets: PreparedImportSheet[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];
    let totalRows = 0;
    let sourceRowCount = 0;
    const addError = (error: string) => {
      if (errors.length < MAX_IMPORT_ERRORS) errors.push(error);
    };
    const addWarning = (warning: string) => {
      if (warnings.length < MAX_IMPORT_ERRORS) warnings.push(warning);
    };

    for (const worksheet of workbook.worksheets) {
      if (worksheet.name === EXCEL_COLUMN_MAPPING_SHEET) continue;
      const headerRow = worksheet.getRow(1);
      if (!headerRow.hasValues) {
        addError(`Sheet "${worksheet.name}": thiếu dòng tiêu đề ở dòng 1.`);
        continue;
      }
      if (headerRow.cellCount > MAX_EXCEL_COLUMNS) {
        addError(
          `Sheet "${worksheet.name}": vượt quá giới hạn ${MAX_EXCEL_COLUMNS} cột.`,
        );
        continue;
      }

      const headerNames: string[] = [];
      for (
        let columnNumber = 1;
        columnNumber <= headerRow.cellCount;
        columnNumber += 1
      ) {
        const value = headerRow.getCell(columnNumber).value;
        if (value === null || value === undefined || value === '') continue;
        if (typeof value !== 'string') {
          addError(
            `Sheet "${worksheet.name}", dòng 1, cột ${columnNumber}: tiêu đề cột phải là tên trường dạng chữ.`,
          );
          continue;
        }
        headerNames.push(value.trim());
      }

      const primaryTableName = this.resolveImportTable(
        worksheet.name,
        headerNames,
        knownTables,
        tableColumns,
      );
      if (!primaryTableName) {
        addError(
          `Sheet "${worksheet.name}": không xác định được bảng chính. Đặt tên sheet trùng tên bảng hoặc alias đã biết.`,
        );
        continue;
      }

      const primaryTable = tablesByName.get(primaryTableName);
      if (!primaryTable) continue;

      const relatedForeignKeys = new Map<string, ImportForeignKey[]>();
      for (const foreignKey of foreignKeys) {
        if (foreignKey.parentTable !== primaryTableName) continue;
        const links = relatedForeignKeys.get(foreignKey.childTable) ?? [];
        links.push(foreignKey);
        relatedForeignKeys.set(foreignKey.childTable, links);
      }

      const mappings = new Map<
        string,
        {
          table: TableMetadata;
          headerColumns: Map<number, ColumnMetadata>;
          sourceColumnNames: Map<number, string>;
          foreignKey?: ImportForeignKey[];
        }
      >();
      const makeMapping = (
        table: TableMetadata,
        relation?: ImportForeignKey[],
      ) => ({
        table,
        headerColumns: new Map<number, ColumnMetadata>(),
        sourceColumnNames: new Map<number, string>(),
        foreignKey: relation,
      });
      mappings.set(primaryTableName, makeMapping(primaryTable));

      for (const [childTableName, relations] of relatedForeignKeys) {
        if (childTableName === primaryTableName) continue;
        const constraints = new Set(
          relations.map(({ constraintName }) => constraintName),
        );
        if (constraints.size !== 1) {
          addWarning(
            `Sheet "${worksheet.name}": bỏ qua bảng liên quan "${childTableName}" vì có nhiều khóa ngoại tới "${primaryTableName}", không thể xác định khóa cần nối.`,
          );
          continue;
        }
        const childTable = tablesByName.get(childTableName);
        if (childTable) {
          mappings.set(childTableName, makeMapping(childTable, relations));
        }
      }

      const seenHeaders = new Set<string>();
      const seenTargetColumns = new Map<string, Set<string>>();
      const ignoredColumnNames: string[] = [];
      for (
        let columnNumber = 1;
        columnNumber <= headerRow.cellCount;
        columnNumber += 1
      ) {
        const value = headerRow.getCell(columnNumber).value;
        if (value === null || value === undefined || value === '') continue;
        if (typeof value !== 'string') continue;

        const columnName = value.trim();
        const resolvedColumnName =
          columnMappingsByWorksheet
            .get(worksheet.name)
            ?.get(columnNumber) ?? columnName;
        const normalizedName =
          this.normalizeImportHeader(resolvedColumnName);
        if (seenHeaders.has(normalizedName)) {
          addError(
            `Sheet "${worksheet.name}": tiêu đề "${columnName}" bị lặp.`,
          );
          continue;
        }
        seenHeaders.add(normalizedName);

        const matches: Array<{
          tableName: string;
          column: ColumnMetadata;
        }> = [];
        for (const [tableName, mapping] of mappings) {
          const columnsByName = new Map(
            mapping.table.columns.map((column) => [
              this.normalizeImportHeader(column.columnName),
              column,
            ]),
          );
          const mappedName = this.resolveImportColumnName(
            tableName,
            resolvedColumnName,
            columnsByName,
          );
          const column = columnsByName.get(mappedName);
          const foreignColumns = new Set(
            (mapping.foreignKey ?? []).map(({ childColumn }) => childColumn),
          );
          if (
            column &&
            column.isGenerated === 'NEVER' &&
            !foreignColumns.has(column.columnName)
          ) {
            matches.push({ tableName, column });
          }
        }

        const selectedMatches = matches;
        if (selectedMatches.length === 0) {
          ignoredColumnNames.push(columnName);
          continue;
        }

        for (const { tableName, column } of selectedMatches) {
          const mapping = mappings.get(tableName);
          if (!mapping) continue;
          const targetColumns =
            seenTargetColumns.get(tableName) ?? new Set<string>();
          if (targetColumns.has(column.columnName)) {
            addError(
              `Sheet "${worksheet.name}": nhiều tiêu đề cùng ánh xạ đến trường "${column.columnName}" của bảng "${tableName}".`,
            );
            continue;
          }
          targetColumns.add(column.columnName);
          seenTargetColumns.set(tableName, targetColumns);
          mapping.headerColumns.set(columnNumber, column);
          mapping.sourceColumnNames.set(columnNumber, columnName);
        }
      }

      if (ignoredColumnNames.length > 0) {
        addWarning(
          `Sheet "${worksheet.name}": bỏ qua các cột không có trường tương ứng trong bảng chính hoặc bảng liên quan: ${ignoredColumnNames.join(', ')}.`,
        );
      }
      for (const [tableName, mapping] of mappings) {
        if (mapping.headerColumns.size === 0) mappings.delete(tableName);
      }
      if (!mappings.has(primaryTableName)) {
        addError(
          `Sheet "${worksheet.name}": không có cột nào khớp với bảng chính "${primaryTableName}".`,
        );
        continue;
      }

      const rowsByTable = new Map<string, PreparedImportRow[]>(
        [...mappings.keys()].map((tableName) => [tableName, []]),
      );
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1 || !row.hasValues) return;
        if (sourceRowCount >= MAX_EXCEL_ROWS) {
          addError(
            `File vượt quá giới hạn ${MAX_EXCEL_ROWS} dòng dữ liệu tổng cộng.`,
          );
          return;
        }
        if (row.cellCount > MAX_EXCEL_COLUMNS) {
          addError(
            `Sheet "${worksheet.name}", dòng ${rowNumber}: vượt quá giới hạn ${MAX_EXCEL_COLUMNS} cột.`,
          );
          return;
        }

        const populatedCells: Array<{ columnNumber: number; value: unknown }> =
          [];
        row.eachCell({ includeEmpty: false }, (cell, columnNumber) => {
          if (
            cell.value !== null &&
            cell.value !== undefined &&
            cell.value !== ''
          ) {
            populatedCells.push({ columnNumber, value: cell.value });
          }
        });
        if (
          populatedCells.length > 0 &&
          populatedCells.every(({ columnNumber, value }) => {
            const header = headerRow.getCell(columnNumber).value;
            return (
              typeof value === 'string' &&
              typeof header === 'string' &&
              this.normalizeImportHeader(value) ===
                this.normalizeImportHeader(header)
            );
          })
        ) {
          return;
        }

        const valuesByTable = new Map<string, JsonRecord>(
          [...mappings.keys()].map((tableName) => [tableName, {}]),
        );
        let parentCode: string | undefined;
        for (
          let columnNumber = 1;
          columnNumber <= row.cellCount;
          columnNumber += 1
        ) {
          const raw = row.getCell(columnNumber).value;
          if (raw === null || raw === undefined || raw === '') continue;
          for (const [tableName, mapping] of mappings) {
            const column = mapping.headerColumns.get(columnNumber);
            if (!column) continue;
            if (raw && typeof raw === 'object' && 'formula' in raw) {
              addError(
                `Sheet "${worksheet.name}", dòng ${rowNumber}: không hỗ trợ công thức Excel tại cột "${mapping.sourceColumnNames.get(columnNumber) ?? column.columnName}".`,
              );
              continue;
            }
            try {
              if (
                tableName === 'thuc_the_diem_den' &&
                column.columnName === 'ma_cha' &&
                ([
                  'smallint',
                  'integer',
                  'bigint',
                  'numeric',
                  'decimal',
                ].includes(column.dataType) ||
                  ['int2', 'int4', 'int8'].includes(column.udtName ?? '')) &&
                typeof raw === 'string' &&
                !/^-?\d+$/u.test(raw.trim())
              ) {
                parentCode = raw.trim();
                continue;
              }
              valuesByTable.get(tableName)![column.columnName] =
                this.convertExcelCell(
                  raw,
                  column,
                  workbook.properties.date1904,
                );
            } catch (error) {
              addError(
                `Sheet "${worksheet.name}", dòng ${rowNumber}, cột "${mapping.sourceColumnNames.get(columnNumber) ?? column.columnName}": ${error instanceof Error ? error.message : 'giá trị không hợp lệ.'}`,
              );
            }
          }
        }

        const hasAnyValue = [...valuesByTable.values()].some(
          (values) => Object.keys(values).length > 0,
        );
        if (!hasAnyValue) return;
        if (
          Object.keys(valuesByTable.get(primaryTableName) ?? {}).length === 0
        ) {
          addWarning(
            `Sheet "${worksheet.name}", dòng ${rowNumber}: bỏ qua vì không có dữ liệu cho bảng chính "${primaryTableName}".`,
          );
          return;
        }
        sourceRowCount += 1;
        const sourceId = `${worksheet.id}:${rowNumber}`;
        const invalidTables = new Set<string>();
        for (const [tableName, mapping] of mappings) {
          const values = valuesByTable.get(tableName) ?? {};
          const isPrimary = tableName === primaryTableName;
          if (!isPrimary && Object.keys(values).length === 0) continue;

          const foreignColumns = new Set(
            (mapping.foreignKey ?? []).map(({ childColumn }) => childColumn),
          );
          const missingRequiredColumns: string[] = [];
          for (const column of mapping.table.columns) {
            if (
              !Object.hasOwn(values, column.columnName) &&
              !foreignColumns.has(column.columnName) &&
              column.isNullable === 'NO' &&
              !column.columnDefault &&
              column.isIdentity !== 'YES' &&
              column.isGenerated === 'NEVER'
            ) {
              missingRequiredColumns.push(column.columnName);
            }
          }
          if (missingRequiredColumns.length > 0) {
            invalidTables.add(tableName);
            addWarning(
              `Sheet "${worksheet.name}", dòng ${rowNumber}: bỏ qua bảng "${tableName}" vì thiếu trường bắt buộc: ${missingRequiredColumns.join(', ')}.`,
            );
          }
        }
        if (invalidTables.has(primaryTableName)) {
          return;
        }

        for (const tableName of mappings.keys()) {
          const values = valuesByTable.get(tableName) ?? {};
          const isPrimary = tableName === primaryTableName;
          if (
            (!isPrimary && Object.keys(values).length === 0) ||
            invalidTables.has(tableName)
          )
            continue;
          rowsByTable.get(tableName)?.push({
            rowNumber,
            sourceId,
            values,
            ...(isPrimary && parentCode ? { parentCode } : {}),
          });
          totalRows += 1;
        }
      });

      for (const [tableName, rows] of rowsByTable) {
        if (rows.length === 0) continue;
        const mapping = mappings.get(tableName);
        if (!mapping) continue;
        sheets.push({
          tableName,
          schemaName,
          columns: mapping.table.columns,
          rows,
          parentTableName:
            tableName === primaryTableName ? undefined : primaryTableName,
          parentForeignKey: mapping.foreignKey,
        });
      }
    }

    return { sheets, foreignKeys, errors, warnings, totalRows };
  }

  private addInferredImportForeignKeys(
    foreignKeys: ImportForeignKey[],
    tablesByName: Map<string, TableMetadata>,
  ): ImportForeignKey[] {
    const result = [...foreignKeys];
    const parentTableName = 'thuc_the_diem_den';
    const parentTable = tablesByName.get(parentTableName);
    const parentColumn = parentTable?.columns.find(
      (column) => column.columnName === 'id' && column.isPrimaryKey,
    );
    if (!parentTable || !parentColumn) return result;

    const candidates = [
      ...[...tablesByName.values()]
        .filter((table) => table.tableName !== parentTableName)
        .map((table) => ({
          table,
          childColumnName: 'ma_thuc_the',
        })),
      { table: parentTable, childColumnName: 'ma_cha' },
    ];

    for (const { table, childColumnName } of candidates) {
      if (
        result.some(
          (foreignKey) =>
            foreignKey.childTable === table.tableName &&
            foreignKey.parentTable === parentTableName,
        )
      ) {
        continue;
      }

      const childColumn = table.columns.find(
        (column) => column.columnName === childColumnName,
      );
      if (
        !childColumn ||
        (childColumn.udtName ?? childColumn.dataType) !==
          (parentColumn.udtName ?? parentColumn.dataType)
      ) {
        continue;
      }

      result.push({
        constraintName: `inferred_${table.tableName}_${childColumnName}`,
        childTable: table.tableName,
        childColumn: childColumnName,
        parentTable: parentTableName,
        parentColumn: parentColumn.columnName,
      });
    }

    return result;
  }

  private normalizeImportHeader(headerName: string): string {
    return headerName
      .replace(/[đĐ]/g, 'd')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/²/g, '2')
      .toLocaleLowerCase('en-US')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private resolveImportColumnName(
    tableName: string,
    headerName: string,
    availableColumns?: Map<string, ColumnMetadata> | Set<string>,
  ): string {
    const explicitColumnName =
      /\[([a-z][a-z0-9_]*)\]\s*$/iu.exec(headerName)?.[1];
    const normalizedName = this.normalizeImportHeader(
      explicitColumnName ?? headerName,
    );
    const alias = IMPORT_COLUMN_ALIASES[tableName]?.[normalizedName];
    const aliasNames = Array.isArray(alias) ? alias : alias ? [alias] : [];
    const candidates = [
      normalizedName,
      ...aliasNames.map((name) => this.normalizeImportHeader(name)),
    ];
    if (!availableColumns) return candidates[0];
    if (availableColumns instanceof Map) {
      const textIdentifier = normalizedName === 'ma_thuc_the';
      const textTypes = new Set([
        'text',
        'character varying',
        'character',
        'varchar',
        'char',
      ]);
      const matchingCandidate = candidates.find((candidate) => {
        const column = availableColumns.get(candidate);
        return (
          column !== undefined &&
          (!textIdentifier || textTypes.has(column.dataType))
        );
      });
      return matchingCandidate ?? (textIdentifier ? '' : candidates[0]);
    }
    return (
      candidates.find((candidate) => availableColumns.has(candidate)) ??
      candidates[0]
    );
  }

  private convertExcelCell(
    value: ExcelJS.CellValue,
    column: ColumnMetadata,
    date1904 = false,
  ): unknown {
    if (value === '\\N') return null;

    let cellValue: unknown = value;
    if (
      typeof value === 'number' &&
      (column.dataType === 'date' || column.dataType.startsWith('timestamp'))
    ) {
      const excelEpoch = date1904
        ? Date.UTC(1904, 0, 1)
        : Date.UTC(1899, 11, 30);
      cellValue = new Date(excelEpoch + value * 24 * 60 * 60 * 1000);
    }
    if (cellValue instanceof Date) {
      if (Number.isNaN(cellValue.getTime())) {
        throw new Error('ngày hoặc giờ Excel không hợp lệ.');
      }
      const isoValue = cellValue.toISOString();
      return column.dataType === 'date' ? isoValue.slice(0, 10) : isoValue;
    }
    if (typeof value === 'object' && value !== null) {
      if ('richText' in value && Array.isArray(value.richText)) {
        cellValue = value.richText.map(({ text }) => text).join('');
      } else if ('text' in value && typeof value.text === 'string') {
        cellValue = value.hyperlink ?? value.text;
      } else {
        throw new Error('kiểu ô Excel này không được hỗ trợ.');
      }
    }

    if (column.dataType === 'boolean') {
      if (typeof cellValue === 'boolean') return cellValue;
      if (typeof cellValue === 'string') {
        const normalized = cellValue.trim().toLocaleLowerCase('vi-VN');
        if (['true', '1', 'yes', 'có'].includes(normalized)) return true;
        if (['false', '0', 'no', 'không'].includes(normalized)) return false;
        if (normalized.startsWith('có ')) return true;
        if (normalized.startsWith('không ')) return false;
      }
      throw new Error('giá trị đúng/sai phải là Có/Không hoặc true/false.');
    }

    if (
      ['smallint', 'integer', 'bigint'].includes(column.udtName ?? '') &&
      typeof cellValue === 'number' &&
      !Number.isSafeInteger(cellValue)
    ) {
      throw new Error(
        'số nguyên vượt độ chính xác của Excel; hãy nhập ô này dưới dạng văn bản.',
      );
    }
    if (
      [
        'numeric',
        'decimal',
        'real',
        'float4',
        'float8',
        'double precision',
      ].includes(column.dataType) ||
      ['int2', 'int4', 'int8'].includes(column.udtName ?? '')
    ) {
      if (typeof cellValue !== 'number' && typeof cellValue !== 'string') {
        throw new Error('trường số phải là số hoặc chuỗi số.');
      }
      if (typeof cellValue === 'number' && !Number.isFinite(cellValue)) {
        throw new Error('trường số phải là một giá trị hữu hạn.');
      }
    }

    if (column.dataType === 'json' || column.dataType === 'jsonb') {
      if (typeof cellValue === 'string') {
        try {
          return JSON.parse(cellValue) as unknown;
        } catch {
          throw new Error('JSON không hợp lệ.');
        }
      }
    }

    return cellValue;
  }

  private async prepareTourismImportMode(
    client: PoolClient,
    prepared: PreparedWorkbook,
    mode: TourismExcelImportMode,
  ): Promise<{ createdDestinations: number; updatedDestinations: number }> {
    const destinationSheets = prepared.sheets.filter(
      (sheet) => sheet.tableName === 'thuc_the_diem_den',
    );
    const destinationRows = destinationSheets.flatMap((sheet) =>
      sheet.rows.map((row) => ({ sheet, row })),
    );
    if (destinationRows.length === 0) {
      return { createdDestinations: 0, updatedDestinations: 0 };
    }
    const primarySheet = destinationSheets[0];
    if (!primarySheet) {
      return { createdDestinations: 0, updatedDestinations: 0 };
    }

    const errors: string[] = [];
    const rowsByCode = new Map<
      string,
      (typeof destinationRows)[number]['row']
    >();
    for (const { sheet, row } of destinationRows) {
      const code = row.values.ma_thuc_the;
      if (typeof code !== 'string' || !code.trim()) {
        errors.push(
          `Bảng "${sheet.tableName}", dòng ${row.rowNumber}: cần nhập Mã thực thể dưới dạng văn bản để đối chiếu.`,
        );
        continue;
      }
      const normalizedCode = code.trim();
      const previousRow = rowsByCode.get(normalizedCode);
      if (previousRow) {
        errors.push(
          `Bảng "${sheet.tableName}", dòng ${row.rowNumber}: mã "${normalizedCode}" bị lặp trong tệp (đã có ở dòng ${previousRow.rowNumber}).`,
        );
        continue;
      }
      row.values.ma_thuc_the = normalizedCode;
      rowsByCode.set(normalizedCode, row);
    }
    if (errors.length > 0) {
      throw new BadRequestException(this.toImportError(prepared, errors));
    }

    const primaryKeyColumns = primarySheet.columns.filter(
      (column) => column.isPrimaryKey,
    );
    if (primaryKeyColumns.length !== 1) {
      throw new BadRequestException(
        this.toImportError(prepared, [
          'Không thể đối chiếu điểm du lịch vì bảng không có một khóa chính duy nhất.',
        ]),
      );
    }
    const primaryKey = primaryKeyColumns[0]?.columnName;
    if (!primaryKey) {
      throw new BadRequestException(
        this.toImportError(prepared, [
          'Không tìm thấy khóa chính của bảng điểm du lịch.',
        ]),
      );
    }
    const codes = [...rowsByCode.keys()];
    const existingResult = await client.query<{
      id: unknown;
      ma_thuc_the: string;
    }>(
      `SELECT ${this.quoteIdentifier(primaryKey)} AS "id", "ma_thuc_the"
       FROM ${this.qualifiedTable(
         primarySheet.tableName,
         primarySheet.schemaName,
       )}
       WHERE BTRIM("ma_thuc_the") = ANY($1::text[])
       FOR UPDATE`,
      [codes],
    );
    const existingByCode = new Map<
      string,
      Array<{ id: unknown; ma_thuc_the: string }>
    >();
    for (const existing of existingResult.rows) {
      const code = existing.ma_thuc_the.trim();
      const matches = existingByCode.get(code) ?? [];
      matches.push(existing);
      existingByCode.set(code, matches);
    }

    let updatedDestinations = 0;
    for (const { sheet, row } of destinationRows) {
      const code = String(row.values.ma_thuc_the);
      const matches = existingByCode.get(code) ?? [];
      if (matches.length > 1) {
        errors.push(
          `Bảng "${sheet.tableName}", dòng ${row.rowNumber}: mã "${code}" khớp nhiều bản ghi trong cơ sở dữ liệu; cần xử lý trùng mã trước khi nhập.`,
        );
        continue;
      }
      const existing = matches[0];
      if (mode === 'add' && existing) {
        errors.push(
          `Bảng "${sheet.tableName}", dòng ${row.rowNumber}: điểm du lịch có mã "${code}" đã tồn tại. Hãy dùng nút Cập nhật Excel để đối chiếu.`,
        );
        continue;
      }
      if (mode !== 'update') continue;

      const suppliedId = row.values[primaryKey];
      if (!existing) {
        if (suppliedId !== undefined) {
          errors.push(
            `Bảng "${sheet.tableName}", dòng ${row.rowNumber}: mã "${code}" không khớp mã điểm du lịch trong cơ sở dữ liệu.`,
          );
        }
        continue;
      }
      if (
        suppliedId !== undefined &&
        String(suppliedId) !== String(existing.id)
      ) {
        errors.push(
          `Bảng "${sheet.tableName}", dòng ${row.rowNumber}: Mã bản ghi không khớp với Mã thực thể "${code}".`,
        );
        continue;
      }
      row.values[primaryKey] = existing.id;
      updatedDestinations += 1;
    }

    if (errors.length > 0) {
      throw new BadRequestException(this.toImportError(prepared, errors));
    }
    return {
      createdDestinations: destinationRows.length - updatedDestinations,
      updatedDestinations,
    };
  }

  private async insertPreparedRows(
    client: PoolClient,
    prepared: PreparedWorkbook,
    allowUpsert = true,
  ): Promise<void> {
    const populatedSheets = prepared.sheets.filter(
      (sheet) => sheet.rows.length > 0,
    );
    const tableNames = [
      ...new Set(populatedSheets.map(({ tableName }) => tableName)),
    ];
    const order = this.getImportOrder(tableNames, prepared.foreignKeys);
    const sheetsByName = new Map<string, PreparedImportSheet[]>();
    for (const sheet of populatedSheets) {
      const sheets = sheetsByName.get(sheet.tableName) ?? [];
      sheets.push(sheet);
      sheetsByName.set(sheet.tableName, sheets);
    }
    const insertedRows = new Map<string, Map<string, JsonRecord>>();
    const insertedEntitiesByCode = new Map<string, JsonRecord>();
    const destinationSheets = sheetsByName.get('thuc_the_diem_den') ?? [];
    const parentCodes = [
      ...new Set(
        destinationSheets.flatMap((sheet) =>
          sheet.rows.flatMap((row) => (row.parentCode ? [row.parentCode] : [])),
        ),
      ),
    ];
    const existingParentsByCode = new Map<string, unknown>();
    if (parentCodes.length > 0) {
      const destinationSheet = destinationSheets[0];
      if (destinationSheet) {
        const existingParents = await client.query<{
          id: unknown;
          ma_thuc_the: string;
        }>(
          `SELECT "id", "ma_thuc_the"
           FROM ${this.qualifiedTable(
             'thuc_the_diem_den',
             destinationSheet.schemaName,
           )}
           WHERE "ma_thuc_the" = ANY($1::text[])`,
          [parentCodes],
        );
        for (const parent of existingParents.rows) {
          existingParentsByCode.set(parent.ma_thuc_the, parent.id);
        }
      }
    }

    for (const tableName of order) {
      for (const sheet of sheetsByName.get(tableName) ?? []) {
        for (const row of sheet.rows) {
          if (tableName === 'thuc_the_diem_den' && row.parentCode) {
            const importedParent = insertedEntitiesByCode.get(row.parentCode);
            const parentId =
              importedParent?.id ?? existingParentsByCode.get(row.parentCode);
            if (parentId !== undefined) {
              row.values.ma_cha = parentId;
            } else {
              delete row.values.ma_cha;
              prepared.warnings.push(
                `Bảng "${tableName}", dòng ${row.rowNumber}: không tìm thấy thực thể cha có mã "${row.parentCode}", để trống trường "ma_cha".`,
              );
            }
          }
          if (sheet.parentTableName && sheet.parentForeignKey?.length) {
            const parent = insertedRows
              .get(row.sourceId)
              ?.get(sheet.parentTableName);
            if (!parent) {
              throw new Error(
                `Không tìm thấy bản ghi bảng cha "${sheet.parentTableName}" cho bảng "${tableName}", dòng ${row.rowNumber}.`,
              );
            }
            for (const relation of sheet.parentForeignKey) {
              const parentValue = parent[relation.parentColumn];
              if (parentValue === undefined) {
                throw new Error(
                  `Không lấy được khóa "${relation.parentColumn}" từ bảng "${sheet.parentTableName}" để liên kết bảng "${tableName}".`,
                );
              }
              const currentValue = row.values[relation.childColumn];
              if (
                currentValue !== undefined &&
                !(
                  currentValue === parentValue ||
                  ((typeof currentValue === 'string' ||
                    typeof currentValue === 'number') &&
                    (typeof parentValue === 'string' ||
                      typeof parentValue === 'number') &&
                    String(currentValue) === String(parentValue))
                )
              ) {
                throw new Error(
                  `Bảng "${tableName}", dòng ${row.rowNumber}: giá trị khóa ngoại "${relation.childColumn}" không khớp bản ghi cha.`,
                );
              }
              row.values[relation.childColumn] = parentValue;
            }
          }

          const entries = Object.entries(row.values);
          const qualifiedTable = this.qualifiedTable(
            tableName,
            sheet.schemaName,
          );
          const columnNames = entries.map(([name]) =>
            this.quoteIdentifier(name),
          );
          const params = entries.map(([, value]) => value);
          const placeholders = entries.map((_, index) => `$${index + 1}`);
          const identityColumns = sheet.columns.some(
            (column) =>
              column.isIdentity === 'YES' &&
              Object.hasOwn(row.values, column.columnName),
          );
          const identityOverride = identityColumns
            ? ' OVERRIDING SYSTEM VALUE'
            : '';
          const returnColumns = new Set(
            sheet.columns
              .filter((column) => column.isPrimaryKey)
              .map((column) => column.columnName),
          );
          for (const relation of prepared.foreignKeys) {
            if (relation.parentTable === tableName) {
              returnColumns.add(relation.parentColumn);
            }
          }
          const returning = [...returnColumns]
            .map((column) => this.quoteIdentifier(column))
            .join(', ');
          const statement =
            entries.length === 0
              ? `INSERT INTO ${qualifiedTable} DEFAULT VALUES${returning ? ` RETURNING ${returning}` : ''}`
              : `INSERT INTO ${qualifiedTable} (${columnNames.join(', ')})${identityOverride}
                 VALUES (${placeholders.join(', ')})${allowUpsert ? this.getImportUpsertClause(sheet.columns, row.values) : ''}${returning ? ` RETURNING ${returning}` : ''}`;

          try {
            const result = await client.query(statement, params);
            const insertedValues = {
              ...row.values,
              ...result.rows[0],
            };
            const tablesForRow =
              insertedRows.get(row.sourceId) ?? new Map<string, JsonRecord>();
            tablesForRow.set(tableName, insertedValues);
            insertedRows.set(row.sourceId, tablesForRow);
            if (
              tableName === 'thuc_the_diem_den' &&
              typeof insertedValues.ma_thuc_the === 'string' &&
              insertedValues.id !== undefined
            ) {
              insertedEntitiesByCode.set(
                insertedValues.ma_thuc_the,
                insertedValues,
              );
            }
          } catch (error) {
            throw new Error(
              this.formatImportError(error, tableName, row.rowNumber),
            );
          }
        }
      }
    }
  }

  private getImportUpsertClause(
    columns: ColumnMetadata[],
    values: JsonRecord,
  ): string {
    const primaryKey = columns
      .filter(
        (column) =>
          column.isPrimaryKey && Object.hasOwn(values, column.columnName),
      )
      .map((column) => column.columnName);
    const allPrimaryKeyColumns = columns.filter(
      (column) => column.isPrimaryKey,
    );
    if (
      primaryKey.length === 0 ||
      primaryKey.length !== allPrimaryKeyColumns.length
    ) {
      return '';
    }

    const primaryKeySet = new Set(primaryKey);
    const updatedColumns = Object.keys(values).filter(
      (columnName) => !primaryKeySet.has(columnName),
    );
    const conflictTarget = primaryKey
      .map((columnName) => this.quoteIdentifier(columnName))
      .join(', ');
    const updateSet =
      updatedColumns.length > 0
        ? updatedColumns
            .map(
              (columnName) =>
                `${this.quoteIdentifier(columnName)} = EXCLUDED.${this.quoteIdentifier(columnName)}`,
            )
            .join(', ')
        : `${this.quoteIdentifier(primaryKey[0])} = EXCLUDED.${this.quoteIdentifier(primaryKey[0])}`;

    return ` ON CONFLICT (${conflictTarget}) DO UPDATE SET ${updateSet}`;
  }

  private getImportOrder(
    tableNames: string[],
    foreignKeys: ImportForeignKey[],
  ): string[] {
    const included = new Set(tableNames);
    const indegree = new Map(tableNames.map((name) => [name, 0]));
    const children = new Map(
      tableNames.map((name) => [name, new Set<string>()]),
    );

    for (const { parentTable, childTable } of foreignKeys) {
      if (
        parentTable !== childTable &&
        included.has(parentTable) &&
        included.has(childTable) &&
        !children.get(parentTable)?.has(childTable)
      ) {
        children.get(parentTable)?.add(childTable);
        indegree.set(childTable, (indegree.get(childTable) ?? 0) + 1);
      }
    }

    const ready = tableNames.filter((name) => indegree.get(name) === 0);
    const order: string[] = [];
    while (ready.length > 0) {
      const table = ready.shift();
      if (!table) continue;
      order.push(table);
      for (const child of children.get(table) ?? []) {
        const remaining = (indegree.get(child) ?? 0) - 1;
        indegree.set(child, remaining);
        if (remaining === 0) ready.push(child);
      }
    }

    if (order.length !== tableNames.length) {
      const unresolved = tableNames.filter((name) => !order.includes(name));
      throw new Error(
        `Quan hệ khóa ngoại tạo vòng lặp giữa các sheet: ${unresolved.join(', ')}. Không thể xác định thứ tự nhập an toàn.`,
      );
    }
    return order;
  }

  private async syncImportSequences(
    client: PoolClient,
    prepared: PreparedWorkbook,
  ): Promise<void> {
    for (const sheet of prepared.sheets) {
      if (sheet.rows.length === 0) continue;
      for (const column of sheet.columns) {
        if (!column.columnDefault?.startsWith('nextval(')) continue;
        const sequenceResult = await client.query<{
          sequenceName: string | null;
        }>('SELECT pg_get_serial_sequence($1, $2) AS "sequenceName"', [
          `${sheet.schemaName}.${sheet.tableName}`,
          column.columnName,
        ]);
        const sequenceName = sequenceResult.rows[0]?.sequenceName;
        if (!sequenceName) continue;
        const tableName = this.qualifiedTable(
          sheet.tableName,
          sheet.schemaName,
        );
        const columnName = this.quoteIdentifier(column.columnName);
        await client.query(
          `SELECT setval(
             $1::regclass,
             GREATEST(
               COALESCE((SELECT MAX(${columnName}) FROM ${tableName}), 1),
               COALESCE(
                 (SELECT last_value FROM pg_sequences WHERE schemaname = $2 AND sequencename = $3),
                 1
               )
             ),
             true
           )`,
          [sequenceName, sheet.schemaName, sequenceName.split('.').pop()],
        );
      }
    }
  }

  private resolveImportTable(
    sheetName: string,
    headerNames: string[],
    knownTables: string[],
    tableColumns: Map<string, Set<string>>,
  ): string | undefined {
    const normalizedSheetName = sheetName.trim().toLocaleLowerCase('en-US');
    if (knownTables.includes(sheetName)) return sheetName;
    if (knownTables.includes(normalizedSheetName)) return normalizedSheetName;

    const aliasTable = IMPORT_TABLE_ALIASES[normalizedSheetName];
    if (aliasTable && knownTables.includes(aliasTable)) return aliasTable;

    const scores = knownTables.map((tableName) => {
      const columns = tableColumns.get(tableName) ?? new Set<string>();
      const matched = new Set<string>();
      for (const headerName of headerNames) {
        const targetColumn = this.resolveImportColumnName(
          tableName,
          headerName,
          columns,
        );
        if (columns.has(targetColumn)) matched.add(targetColumn);
      }
      return { tableName, score: matched.size };
    });
    const bestScore = Math.max(0, ...scores.map(({ score }) => score));
    const bestMatches = scores.filter(({ score }) => score === bestScore);
    if (bestScore < 2 || bestMatches.length !== 1) return undefined;
    return bestMatches[0]?.tableName;
  }

  private toImportResult(prepared: PreparedWorkbook): ExcelImportResult {
    const rowCounts = new Map<string, number>();
    for (const sheet of prepared.sheets) {
      if (sheet.rows.length === 0) continue;
      rowCounts.set(
        sheet.tableName,
        (rowCounts.get(sheet.tableName) ?? 0) + sheet.rows.length,
      );
    }
    return {
      totalRows: prepared.totalRows,
      tables: [...rowCounts].map(([tableName, rowCount]) => ({
        tableName,
        rowCount,
      })),
      warnings: prepared.warnings,
    };
  }

  private toImportError(prepared: PreparedWorkbook, errors: string[]) {
    const tables = this.toImportResult(prepared).tables;
    return {
      message: errors[0] ?? 'File Excel không hợp lệ.',
      errors: errors.slice(0, MAX_IMPORT_ERRORS),
      totalRows: prepared.totalRows,
      tables,
      warnings: prepared.warnings,
    };
  }

  private formatImportError(
    error: unknown,
    tableName?: string,
    rowNumber?: number,
  ): string {
    if (error instanceof Error && !('code' in error)) return error.message;
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';
    const reason: Record<string, string> = {
      '23503': 'khóa ngoại không khớp bản ghi cha.',
      '23505': 'bị trùng khóa chính hoặc giá trị duy nhất.',
      '23502': 'thiếu giá trị bắt buộc.',
      '23514': 'vi phạm điều kiện kiểm tra của CSDL.',
      '22P02': 'giá trị không đúng kiểu dữ liệu.',
      '22001': 'giá trị dài hơn giới hạn của cột.',
      '22003': 'giá trị số vượt giới hạn của cột.',
      '22007': 'ngày hoặc giờ không hợp lệ.',
    };
    const location =
      tableName && rowNumber ? `Bảng "${tableName}", dòng ${rowNumber}: ` : '';
    return `${location}${reason[code] ?? 'CSDL từ chối dữ liệu.'}`;
  }

  private ensureTestMode(): void {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
  }

  private readValues(
    input: unknown,
    columns: ColumnMetadata[],
    updating: boolean,
  ): JsonRecord {
    const values = this.readBody(input);
    const metadata = new Map(
      columns.map((column) => [column.columnName, column]),
    );

    for (const name of Object.keys(values)) {
      const column = metadata.get(name);
      if (!column) {
        throw new BadRequestException(
          `Trường "${name}" không tồn tại trong bảng.`,
        );
      }
      if (column.isGenerated !== 'NEVER' || column.isIdentity === 'YES') {
        throw new BadRequestException(`Trường "${name}" được CSDL tự sinh.`);
      }
      if (updating && column.isPrimaryKey) {
        throw new BadRequestException('Không thể thay đổi khóa chính.');
      }
    }

    return values;
  }

  private readBody(input: unknown): JsonRecord {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException(
        'Dữ liệu gửi lên phải là một đối tượng JSON.',
      );
    }
    return input as JsonRecord;
  }

  private readKey(input: unknown, primaryKey: string[]): JsonRecord {
    const key = this.readBody(input);
    const keyNames = Object.keys(key);
    if (
      keyNames.length !== primaryKey.length ||
      primaryKey.some((name) => !Object.hasOwn(key, name))
    ) {
      throw new BadRequestException('Cần gửi đủ giá trị của khóa chính.');
    }
    return key;
  }

  private requirePrimaryKey(table: TableMetadata): string[] {
    const columns = table.columns
      .filter((column) => column.isPrimaryKey)
      .map((column) => column.columnName);
    if (columns.length === 0) {
      throw new BadRequestException(
        'Bảng không có khóa chính nên không thể sửa hoặc xóa an toàn.',
      );
    }
    return columns;
  }

  private keyCondition(
    columns: string[],
    key: JsonRecord,
    firstParameter: number,
  ): { sql: string; values: unknown[] } {
    return {
      sql: columns
        .map(
          (column, index) =>
            `${this.quoteIdentifier(column)} = $${firstParameter + index}`,
        )
        .join(' AND '),
      values: columns.map((column) => key[column]),
    };
  }

  private qualifiedTable(
    tableName: string,
    schemaName = this.schemaName,
  ): string {
    return `${this.quoteIdentifier(schemaName)}.${this.quoteIdentifier(tableName)}`;
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }

  private get schemaName(): string {
    return process.env.TEST_DB_SCHEMA || 'public';
  }

  private getPool(allowProduction = false): Pool {
    if (!allowProduction) this.ensureTestMode();
    if (!process.env.DB_PASSWORD) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD. Tạo file du_lich/.env từ .env.example, nhập mật khẩu PostgreSQL rồi khởi động lại ứng dụng.',
      );
    }
    this.pool ??= new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE || 'du_lich_na',
    });
    return this.pool;
  }
}
