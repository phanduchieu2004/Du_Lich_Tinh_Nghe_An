import ExcelJS from 'exceljs';
import { BadRequestException } from '@nestjs/common';
import { TestService } from './kiem-thu-dich-vu.js';

describe('TestService Excel import', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('selects Lao translations for published handbook records', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const pool = {
      query: vi.fn().mockResolvedValue({
        rows: [
          {
            id: 2,
            title: 'Cẩm nang',
            title_en: null,
            title_lo: 'ປຶ້ມຄູ່ມື',
            description: 'Mô tả',
            description_en: null,
            description_lo: 'ລາຍລະອຽດ',
            category: 'Du lịch',
            category_en: null,
            category_lo: 'ການທ່ອງທ່ຽວ',
            file_name: 'guide.pdf',
            file_size: 10,
            is_published: true,
            display_order: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(service.getHandbooks(true)).resolves.toMatchObject([
      {
        title_lo: 'ປຶ້ມຄູ່ມື',
        description_lo: 'ລາຍລະອຽດ',
        category_lo: 'ການທ່ອງທ່ຽວ',
      },
    ]);
    expect(pool.query.mock.calls[0]?.[0]).toContain("->>'title_lo'");
  });

  it('loads all permitted Excel columns and rows without paginated count queries', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [
      {
        columnName: 'id',
        dataType: 'integer',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      {
        columnName: 'ten_tieng_viet',
        dataType: 'text',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({
          rows: [{ id: 1, ten_tieng_viet: 'Khu du lịch mẫu' }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getAdminExcelTable('thuc_the_diem_den', true),
    ).resolves.toEqual({
      columns,
      rows: [{ id: 1, ten_tieng_viet: 'Khu du lịch mẫu' }],
    });

    expect(pool.query).toHaveBeenCalledTimes(2);
    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'ORDER BY "id" DESC',
    );
    expect(pool.query.mock.calls[1]?.[0]).not.toContain('LIMIT');
  });

  it('reports the missing PostgreSQL password instead of a generic error', async () => {
    vi.stubEnv('DB_PASSWORD', '');

    await expect(new TestService().getTables()).rejects.toThrow(
      'Chưa cấu hình DB_PASSWORD',
    );
  });

  it('hides selected tables from the database UI without dropping them', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const pool = {
      query: vi.fn().mockResolvedValue({
        rows: [{ tableName: 'thuc_the_diem_den' }],
      }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(service.getTables()).resolves.toEqual({
      schema: 'public',
      tables: ['thuc_the_diem_den'],
    });

    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'table_name <> ALL($2::text[])',
    );
    expect(pool.query.mock.calls[0]?.[1]).toEqual([
      'public',
      [
        'spatial_ref_sys',
        'cam_nang_dien_tu',
        'noi_dung_thuc_the',
        'media_360_hotspots',
        'du_lieu_han_nom',
        'bao_ton',
        'admin_accounts',
        'admin_sessions',
        'users',
      ],
    ]);
  });

  it('uses the production pool and filters sensitive tables in the admin database view', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DB_PASSWORD', 'test-password');
    vi.stubEnv('TEST_DB_SCHEMA', 'test_schema');
    const pool = {
      query: vi.fn().mockResolvedValue({
        rows: [{ tableName: 'thuc_the_diem_den' }],
      }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(service.getTables(true, true)).resolves.toEqual({
      schema: 'public',
      tables: ['thuc_the_diem_den'],
    });

    expect(pool.query.mock.calls[0]?.[0]).toContain(
      "sensitive_column.data_type = 'bytea'",
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'sensitive_column.column_name ~*',
    );
    expect(pool.query.mock.calls[0]?.[1]).toEqual([
      'public',
      expect.arrayContaining(['admin_accounts', 'admin_sessions', 'users']),
    ]);
    expect(pool.query.mock.calls[0]?.[1]?.[1]).not.toContain(
      'thuc_the_diem_den',
    );
  });

  it('keeps production admin table reads in the public schema', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DB_PASSWORD', 'test-password');
    vi.stubEnv('TEST_DB_SCHEMA', 'test_schema');
    const columns = [
      {
        tableName: 'danh_nhan',
        columnName: 'id',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      {
        tableName: 'danh_nhan',
        columnName: 'ten',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({
          rows: [{ id: 3, ten: 'Tên', __admin_total: '1' }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getRows('danh_nhan', '', 1, true, true),
    ).resolves.toMatchObject({
      schema: 'public',
      table: 'danh_nhan',
      rows: [{ id: 3, ten: 'Tên' }],
    });

    expect(pool.query.mock.calls[0]?.[1]?.[0]).toBe('public');
    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'SELECT "id", "ten", COUNT(*) OVER()::text AS "__admin_total"',
    );
    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'FROM "public"."danh_nhan"',
    );
    expect(pool.query.mock.calls[1]?.[0]).not.toContain('SELECT *');
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  it('uses an exact count when a requested page has no rows', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [{
      tableName: 'danh_nhan',
      columnName: 'id',
      dataType: 'integer',
      udtName: 'int4',
      isNullable: 'NO',
      columnDefault: null,
      isIdentity: 'NO',
      isGenerated: 'NEVER',
      isPrimaryKey: true,
    }];
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '51' }] }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getRows('danh_nhan', '', 2, true, true),
    ).resolves.toMatchObject({
      rows: [],
      total: 51,
      page: 2,
    });

    expect(pool.query).toHaveBeenCalledTimes(3);
    expect(pool.query.mock.calls[2]?.[0]).toContain('COUNT(*)::text AS count');
  });

  it('loads one complete row with language-specific column groups for editing', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [
      {
        tableName: 'danh_nhan',
        columnName: 'id',
        dataType: 'integer',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      ...(['vi', 'en', 'lo'] as const).map((language) => ({
        tableName: 'danh_nhan',
        columnName: `ten_tieng_${language === 'vi' ? 'viet' : language === 'en' ? 'anh' : 'lao'}`,
        dataType: 'text',
        isNullable: 'YES' as const,
        columnDefault: null,
        isIdentity: 'NO' as const,
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      })),
    ];
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({
          rows: [{
            id: 3,
            ten_tieng_viet: 'Tên Việt',
            ten_tieng_anh: 'English name',
            ten_tieng_lao: 'ຊື່ພາສາລາວ',
          }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getRow('danh_nhan', { key: { id: 3 } }, true, true),
    ).resolves.toMatchObject({
      row: {
        id: 3,
        ten_tieng_viet: 'Tên Việt',
        ten_tieng_anh: 'English name',
        ten_tieng_lao: 'ຊື່ພາສາລາວ',
      },
      columnsByLanguage: {
        vi: expect.arrayContaining([
          expect.objectContaining({ columnName: 'ten_tieng_viet' }),
        ]),
        en: expect.arrayContaining([
          expect.objectContaining({ columnName: 'ten_tieng_anh' }),
        ]),
        lo: expect.arrayContaining([
          expect.objectContaining({ columnName: 'ten_tieng_lao' }),
        ]),
      },
      primaryKey: ['id'],
    });

    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'SELECT "id", "ten_tieng_viet", "ten_tieng_anh", "ten_tieng_lao"',
    );
    expect(pool.query.mock.calls[1]?.[1]).toEqual([3]);
  });

  it('returns localized columns and searches only the selected language', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [
      { columnName: 'id', isPrimaryKey: true },
      { columnName: 'ma_thuc_the', isPrimaryKey: false },
      { columnName: 'name', isPrimaryKey: false },
      { columnName: 'name_en', isPrimaryKey: false },
      { columnName: 'description', isPrimaryKey: false },
      { columnName: 'description_en', isPrimaryKey: false },
      { columnName: 'ten_tieng_viet', isPrimaryKey: false },
      { columnName: 'ten_tieng_anh', isPrimaryKey: false },
      { columnName: 'name_lo', isPrimaryKey: false },
      { columnName: 'description_lo', isPrimaryKey: false },
      { columnName: 'ten_tieng_lao', isPrimaryKey: false },
    ].map(({ columnName, isPrimaryKey }) => ({
      tableName: 'danh_nhan',
      columnName,
      dataType: 'text',
      udtName: 'text',
      isNullable: 'YES' as const,
      columnDefault: null,
      isIdentity: 'NO' as const,
      isGenerated: 'NEVER',
      isPrimaryKey,
    }));
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({ rows: [{ id: 1, __admin_total: '1' }] })
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({ rows: [{ id: 1, __admin_total: '1' }] })
        .mockResolvedValueOnce({ rows: columns })
        .mockResolvedValueOnce({ rows: [{ id: 1, __admin_total: '1' }] }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const vietnamese = await service.getRows(
      'danh_nhan',
      'tim',
      1,
      true,
      true,
      'vi',
    );
    const english = await service.getRows(
      'danh_nhan',
      'search',
      1,
      true,
      true,
      'en',
    );
    const lao = await service.getRows(
      'danh_nhan',
      'ຄົ້ນຫາ',
      1,
      true,
      true,
      'lo',
    );

    expect(vietnamese.columns.map(({ columnName }) => columnName)).toEqual([
      'id',
      'ma_thuc_the',
      'name',
      'description',
      'ten_tieng_viet',
    ]);
    expect(english.columns.map(({ columnName }) => columnName)).toEqual([
      'id',
      'ma_thuc_the',
      'name_en',
      'description_en',
      'ten_tieng_anh',
    ]);
    expect(lao.columns.map(({ columnName }) => columnName)).toEqual([
      'id',
      'ma_thuc_the',
      'name_lo',
      'description_lo',
      'ten_tieng_lao',
    ]);
    expect(pool.query.mock.calls[1]?.[0]).toContain('"name"::text ILIKE $1');
    expect(pool.query.mock.calls[1]?.[0]).not.toContain(
      '"name_en"::text ILIKE $1',
    );
    expect(pool.query.mock.calls[3]?.[0]).toContain(
      '"name_en"::text ILIKE $1',
    );
    expect(pool.query.mock.calls[3]?.[0]).not.toContain(
      '"name"::text ILIKE $1',
    );
    expect(pool.query.mock.calls[5]?.[0]).toContain(
      '"name_lo"::text ILIKE $1',
    );
    expect(pool.query.mock.calls[5]?.[0]).not.toContain(
      '"name_en"::text ILIKE $1',
    );
    expect(pool.query).toHaveBeenCalledTimes(6);
  });

  it('returns only the display fields needed by tourism management categories', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({
          rows: [{ id: 3, ten_tieng_viet: 'Địa điểm', __admin_total: '1' }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: '7', ten_le_hoi: 'Lễ hội', __admin_total: '1' }],
        })
        .mockResolvedValueOnce({
          rows: [{
            id: 3,
            ten_tieng_viet: 'Địa điểm',
            thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
            mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
            diem_chup_anh_dep: 'Bờ hồ',
            hoat_dong_theo_mua: 'Ngắm hoa',
            luu_y_thoi_tiet: 'Chuẩn bị áo mưa.',
            trang_thai: true,
            __admin_total: '1',
          }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getAdminTourismRows('destinations', 'địa', 1),
    ).resolves.toMatchObject({
      category: 'destinations',
      rows: [{ id: 3, ten_tieng_viet: 'Địa điểm' }],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    await expect(
      service.getAdminTourismRows('festivals', 'lễ', 1),
    ).resolves.toMatchObject({
      category: 'festivals',
      rows: [{ id: '7', ten_le_hoi: 'Lễ hội' }],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    await expect(
      service.getAdminTourismRows('best-times', 'mùa', 1),
    ).resolves.toMatchObject({
      category: 'best-times',
      rows: [{
        id: 3,
        ten_tieng_viet: 'Địa điểm',
        thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
        mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
        diem_chup_anh_dep: 'Bờ hồ',
      }],
      total: 1,
      page: 1,
      pageSize: 50,
    });

    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."thuc_the_diem_den"',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'WHERE (destination."ma_cha" IS NULL OR destination."ma_cha" = destination."ma_thuc_the") AND',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain('COUNT(*) OVER()');
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'SELECT "id", "ten_tieng_viet", "loai_thuc_the", "cap_xep_hang", "dia_chi_hien_hanh", "trang_thai", "ma_thuc_the", "ma_cha"',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'AS "childCount"',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'AS "parentId"',
    );
    expect(pool.query.mock.calls[0]?.[0]).not.toContain('raw_data');
    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'FROM "public"."vhttdl_le_hoi"',
    );
    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'SELECT "id", "ten_le_hoi", "ten_xa_phuong", "dia_diem", "tu_ngay", "den_ngay", "quy_mo", "noi_dung_chinh", "trang_thai"',
    );
    expect(pool.query.mock.calls[1]?.[0]).not.toContain('raw_data');
    expect(pool.query.mock.calls[2]?.[0]).toContain(
      'FROM "public"."thuc_the_diem_den"',
    );
    expect(pool.query.mock.calls[2]?.[0]).toContain(
      '"thoi_diem_tham_quan_dep_nhat"::text ILIKE $1',
    );
    expect(pool.query.mock.calls[2]?.[0]).toContain(
      'SELECT "id", "ten_tieng_viet", "thoi_diem_tham_quan_dep_nhat", "mo_ta_thoi_diem_tham_quan", "diem_chup_anh_dep", "hoat_dong_theo_mua", "luu_y_thoi_tiet", "trang_thai"',
    );
    expect(pool.query.mock.calls[2]?.[0]).not.toContain('raw_data');
  });

  it('updates or clears only the destination best-time field', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({
          rows: [{
            id: 3,
            ten_tieng_viet: 'Địa điểm',
            thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
            mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
            diem_chup_anh_dep: 'Bờ hồ',
            hoat_dong_theo_mua: null,
            luu_y_thoi_tiet: 'Chuẩn bị áo mưa.',
          }],
          rowCount: 1,
        })
        .mockResolvedValueOnce({ rows: [{ id: 3 }], rowCount: 1 }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.updateAdminDestinationBestTime(3, {
        bestTime: '  Tháng 3–5  ',
        description: ' Cảnh sắc xanh tươi. ',
        photoSpots: ' Bờ hồ ',
        seasonalActivities: '',
        weatherNotes: ' Chuẩn bị áo mưa. ',
      }),
    ).resolves.toMatchObject({
      id: 3,
      thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
      mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
      diem_chup_anh_dep: 'Bờ hồ',
      hoat_dong_theo_mua: null,
      luu_y_thoi_tiet: 'Chuẩn bị áo mưa.',
    });

    await expect(service.deleteAdminDestinationBestTime(3)).resolves.toEqual({
      deleted: true,
    });

    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'SET "thoi_diem_tham_quan_dep_nhat" = $2',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      '"mo_ta_thoi_diem_tham_quan" = $3',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      '"diem_chup_anh_dep" = $4',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      '"hoat_dong_theo_mua" = $5',
    );
    expect(pool.query.mock.calls[0]?.[1]).toEqual([
      3,
      'Tháng 3–5',
      'Cảnh sắc xanh tươi.',
      'Bờ hồ',
      null,
      'Chuẩn bị áo mưa.',
    ]);
    expect(pool.query.mock.calls[1]?.[0]).toContain(
      'SET "thoi_diem_tham_quan_dep_nhat" = NULL',
    );
    expect(pool.query.mock.calls[1]?.[0]).not.toContain('DELETE FROM');
  });

  it('returns a destination and every descendant for a folder view', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const parent = {
      id: 42,
      ten_tieng_viet: 'Khu di tích Kim Liên',
      ma_thuc_the: 'NA-DD-01-Z01',
      ma_cha: null,
    };
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [parent] })
        .mockResolvedValueOnce({
          rows: [
            {
              ...parent,
              childCount: 2,
              parentId: null,
              __admin_total: '3',
            },
            {
              id: 43,
              ten_tieng_viet: 'Nhà lưu niệm',
              ma_thuc_the: 'NA-DD-01-Z01-S01',
              ma_cha: 'NA-DD-01-Z01',
              childCount: 0,
              parentId: 42,
            },
          ],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getAdminTourismRows('destinations', '', 1, 42),
    ).resolves.toMatchObject({
      category: 'destinations',
      parent,
      rows: [
        expect.objectContaining({ id: 42, childCount: 2 }),
        expect.objectContaining({ id: 43, childCount: 0 }),
      ],
      total: 3,
      page: 1,
      pageSize: 50,
    });

    const calls = pool.query.mock.calls as unknown as Array<
      [string, unknown[]]
    >;
    expect(calls[1]?.[0]).toContain('WITH RECURSIVE destination_tree');
    expect(calls[1]?.[0]).toContain('child."ma_cha" = parent.code');
    expect(calls[1]?.[1]).toEqual([42, 50, 0]);
  });

  it('never exposes authentication tables through the admin database editor', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const pool = { query: vi.fn() };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getRows('admin_sessions', '', 1, true, true),
    ).rejects.toThrow('Không tìm thấy bảng');
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('maps artifact 3D and version fields to their database columns', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [
      {
        tableName: 'hien_vat',
        columnName: 'ma_hien_vat',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'hien_vat',
        columnName: 'ten_hien_vat',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'hien_vat',
        columnName: 'mo_hinh_3d',
        dataType: 'boolean',
        udtName: 'bool',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'hien_vat',
        columnName: 'version_data',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const client = {
      query: vi.fn(async (_statement: string) => ({
        rows: [{}],
        rowCount: 1,
      })),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('information_schema.tables')) {
          return { rows: [{ tableName: 'hien_vat' }] };
        }
        if (statement.includes('pg_constraint')) return { rows: [] };
        if (statement.includes('information_schema.columns')) {
          return { rows: columns };
        }
        return { rows: [] };
      }),
      connect: vi.fn(async () => client),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const workbook = new ExcelJS.Workbook();
    const workbookSheet = workbook.addWorksheet('mau_1c_hien_vat');
    workbookSheet.addRow([
      'Mã hiện vật',
      'Tên hiện vật',
      '3D',
      'Phiên bản khảo sát',
    ]);
    workbookSheet.addRow(['OB-01', 'Bộ phản gỗ', 'Có', 1]);
    const shortVersionSheet = workbook.addWorksheet('1c_hien_vat');
    shortVersionSheet.addRow([
      'Mã hiện vật',
      'Tên hiện vật',
      '3D',
      'Phiên dữ liệu',
    ]);
    shortVersionSheet.addRow(['OB-02', 'Án thư', 'Không', 2]);
    const columnMapping = workbook.addWorksheet('_excel_column_mapping');
    columnMapping.state = 'veryHidden';
    columnMapping.addRow(['worksheet_name', 'column_number', 'column_name']);
    columnMapping.addRow([workbookSheet.name, 4, 'version_data']);

    const result = await service.importExcel(
      Buffer.from(await workbook.xlsx.writeBuffer()),
    );

    expect(result.tables).toEqual([{ tableName: 'hien_vat', rowCount: 2 }]);
    const inserts = client.query.mock.calls.filter(([statement]) =>
      statement.includes('INSERT INTO "public"."hien_vat"'),
    );
    expect(inserts).toHaveLength(2);
    expect(inserts[0]?.[0]).toContain('"mo_hinh_3d"');
    expect(inserts[0]?.[0]).toContain('"version_data"');
    expect(inserts[0]?.[1]).toEqual(['OB-01', 'Bộ phản gỗ', true, 1]);
    expect(inserts[1]?.[1]).toEqual(['OB-02', 'Án thư', false, 2]);
  });

  it('maps the supplied Vietnamese workbook columns to the live destination schema', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const metadata = (
      tableName: string,
      columnName: string,
      dataType: string,
      options: Partial<{
        nullable: 'YES' | 'NO';
        defaultValue: string;
        primaryKey: boolean;
      }> = {},
    ) => ({
      tableName,
      columnName,
      dataType,
      udtName: dataType === 'integer' ? 'int4' : dataType,
      isNullable: options.nullable ?? 'YES',
      columnDefault: options.defaultValue ?? null,
      isIdentity: 'NO',
      isGenerated: 'NEVER',
      isPrimaryKey: options.primaryKey ?? false,
    });

    const columns = [
      metadata('thuc_the_diem_den', 'id', 'integer', {
        nullable: 'NO',
        defaultValue: "nextval('thuc_the_diem_den_id_seq'::regclass)",
        primaryKey: true,
      }),
      metadata('thuc_the_diem_den', 'ma_thuc_the', 'character varying'),
      metadata('thuc_the_diem_den', 'ma_cha', 'integer'),
      metadata('thuc_the_diem_den', 'cap_do', 'character varying'),
      metadata('thuc_the_diem_den', 'phan_nhom', 'character varying'),
      metadata('thuc_the_diem_den', 'loai_thuc_the', 'character varying', {
        nullable: 'NO',
      }),
      metadata('thuc_the_diem_den', 'ten_tieng_viet', 'character varying', {
        nullable: 'NO',
      }),
      metadata('thuc_the_diem_den', 'mo_ta_ngan', 'text'),
      metadata('thuc_the_diem_den', 'dien_tich', 'numeric'),
      metadata('thuc_the_diem_den', 'thu_tu_hien_thi', 'integer'),
      metadata('noi_dung_thuc_the', 'id', 'integer', {
        nullable: 'NO',
        defaultValue: "nextval('noi_dung_thuc_the_id_seq'::regclass)",
        primaryKey: true,
      }),
      metadata('noi_dung_thuc_the', 'ma_thuc_the', 'integer', {
        nullable: 'NO',
      }),
      metadata('noi_dung_thuc_the', 'lich_su_hinh_thanh', 'text'),
      metadata('noi_dung_thuc_the', 'gia_tri_noi_bat', 'text'),
      metadata('noi_dung_thuc_the', 'gia_tri_du_lich', 'text'),
      metadata('noi_dung_thuc_the', 'dac_diem_kien_truc', 'text'),
      metadata('noi_dung_thuc_the', 'mo_ta_chi_tiet', 'text'),
      metadata('chi_tiet_tien_ich', 'id', 'integer', {
        nullable: 'NO',
        defaultValue: "nextval('chi_tiet_tien_ich_id_seq'::regclass)",
        primaryKey: true,
      }),
      metadata('chi_tiet_tien_ich', 'ma_thuc_the', 'integer', {
        nullable: 'NO',
      }),
      metadata('chi_tiet_tien_ich', 'gio_hoat_dong', 'character varying'),
      metadata('chi_tiet_tien_ich', 'suc_chua_cong_suat', 'text'),
      metadata('chi_tiet_tien_ich', 'ho_tro_nguoi_khuyet_tat', 'boolean'),
      metadata('media', 'id', 'integer', {
        nullable: 'NO',
        defaultValue: "nextval('media_id_seq'::regclass)",
        primaryKey: true,
      }),
      metadata('media', 'ma_thuc_the', 'integer', { nullable: 'NO' }),
      metadata('media', 'has_360', 'boolean'),
    ];
    const foreignKeys = [
      {
        constraintName: 'fk_thuc_the_cha',
        childTable: 'thuc_the_diem_den',
        childColumn: 'ma_cha',
        parentTable: 'thuc_the_diem_den',
        parentColumn: 'id',
      },
      ...['noi_dung_thuc_the', 'chi_tiet_tien_ich', 'media'].map(
        (childTable) => ({
          constraintName: `${childTable}_ma_thuc_the_fkey`,
          childTable,
          childColumn: 'ma_thuc_the',
          parentTable: 'thuc_the_diem_den',
          parentColumn: 'id',
        }),
      ),
    ];
    let nextId = 100;
    const entityIds = new Map<string, number>();
    const client = {
      query: vi.fn(async (statement: string, values: unknown[] = []) => {
        if (statement.includes('INSERT INTO "public"."thuc_the_diem_den"')) {
          nextId += 1;
          entityIds.set(String(values[0]), nextId);
          return { rows: [{ id: nextId }], rowCount: 1 };
        }
        if (statement.includes('SELECT "id" FROM "public"."thuc_the_diem_den"')) {
          return { rows: [], rowCount: 0 };
        }
        return { rows: [{ id: ++nextId }], rowCount: 1 };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('information_schema.tables')) {
          return {
            rows: [
              { tableName: 'thuc_the_diem_den' },
              { tableName: 'noi_dung_thuc_the' },
              { tableName: 'chi_tiet_tien_ich' },
              { tableName: 'media' },
            ],
          };
        }
        if (statement.includes('pg_constraint')) return { rows: foreignKeys };
        if (statement.includes('information_schema.columns')) {
          return { rows: columns };
        }
        return { rows: [] };
      }),
      connect: vi.fn(async () => client),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('mau_1b_khu_vuc');
    worksheet.addRow([
      'Mã thực thể',
      'Mã cha',
      'Cấp độ',
      'Tên tiếng Việt',
      'Loại thực thể',
      'Mô tả chung',
      'Diện tích (m²)',
      'Lịch sử',
      'Giá trị nổi bật',
      'Giá trị du lịch',
      'Giá trị kiến trúc',
      'Câu chuyện kể',
      'Thời gian mở cửa',
      'Sức chứa',
      'Thứ tự tham quan',
      'Tiếp cận người khuyết tật',
      'Có Panorama 360',
    ]);
    worksheet.addRow([
      'ROOT',
      'NOT-IN-FILE',
      'zone',
      'Khu vực gốc',
      'Điểm đến',
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    worksheet.addRow([
      'CHILD',
      'ROOT',
      'sub-zone',
      'Khu vực con',
      'Điểm tham quan',
      'Mô tả khu vực',
      1200,
      'Lịch sử mẫu',
      'Giá trị mẫu',
      'Giá trị du lịch mẫu',
      'Kiến trúc mẫu',
      'Câu chuyện mẫu',
      '08:00 - 17:00',
      250,
      3,
      'Có lối đi xe lăn',
      'Có',
    ]);
    worksheet.addRow(['Mã thực thể']);
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

    const result = await service.importExcel(buffer);

    expect(result.tables).toEqual([
      { tableName: 'thuc_the_diem_den', rowCount: 2 },
      { tableName: 'noi_dung_thuc_the', rowCount: 1 },
      { tableName: 'chi_tiet_tien_ich', rowCount: 1 },
      { tableName: 'media', rowCount: 1 },
    ]);
    expect(result.warnings.some((warning) => warning.includes('NOT-IN-FILE'))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes('dòng 4'))).toBe(
      false,
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."thuc_the_diem_den"'),
      ['ROOT', 'zone', 'Khu vực gốc', 'Điểm đến'],
    );
    const childEntityInsert = client.query.mock.calls.find(
      ([statement, values]) =>
        statement.includes('INSERT INTO "public"."thuc_the_diem_den"') &&
        values[0] === 'CHILD',
    );
    expect(childEntityInsert?.[1]).toEqual([
      'CHILD',
      'sub-zone',
      'Khu vực con',
      'Điểm tham quan',
      'Mô tả khu vực',
      1200,
      3,
      entityIds.get('ROOT'),
    ]);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."noi_dung_thuc_the"'),
      [
        'Lịch sử mẫu',
        'Giá trị mẫu',
        'Giá trị du lịch mẫu',
        'Kiến trúc mẫu',
        'Câu chuyện mẫu',
        entityIds.get('CHILD'),
      ],
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."chi_tiet_tien_ich"'),
      ['08:00 - 17:00', 250, entityIds.get('CHILD')],
    );
    expect(
      result.warnings.some((warning) =>
        warning.includes('Tiếp cận người khuyết tật'),
      ),
    ).toBe(true);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."media"'),
      [true, entityIds.get('CHILD')],
    );
  });

  it('rejects duplicate destination codes in add mode and merges updates by code', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'id',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: "nextval('thuc_the_diem_den_id_seq'::regclass)",
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'ma_thuc_the',
        dataType: 'character varying',
        udtName: 'varchar',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'ten_tieng_viet',
        dataType: 'character varying',
        udtName: 'varchar',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'mo_ta_ngan',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const makeImportService = (
      existingRows: Array<{ id: number; ma_thuc_the: string }>,
    ) => {
      const insertValues: unknown[][] = [];
      const client = {
        query: vi.fn(async (statement: string, values: unknown[] = []) => {
          if (statement.includes('WHERE BTRIM("ma_thuc_the") = ANY($1::text[])')) {
            return { rows: existingRows, rowCount: existingRows.length };
          }
          if (statement.includes('INSERT INTO "public"."thuc_the_diem_den"')) {
            insertValues.push(values);
            return { rows: [{ id: 42 }], rowCount: 1 };
          }
          return { rows: [], rowCount: 1 };
        }),
        release: vi.fn(),
      };
      const pool = {
        query: vi.fn(async (statement: string) => {
          if (statement.includes('information_schema.tables')) {
            return { rows: [{ tableName: 'thuc_the_diem_den' }] };
          }
          if (statement.includes('information_schema.columns')) {
            return { rows: columns };
          }
          return { rows: [] };
        }),
        connect: vi.fn(async () => client),
      };
      const service = new TestService();
      Reflect.set(service, 'pool', pool);
      return { service, client, insertValues };
    };
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('thuc_the_diem_den');
    worksheet.addRow(['ma_thuc_the', 'ten_tieng_viet', 'mo_ta_ngan']);
    worksheet.addRow(['NA-001', 'Tên mới', null]);
    worksheet.addRow(['NA-002', 'Điểm mới', 'Mô tả mới']);
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

    const addImport = makeImportService([{ id: 41, ma_thuc_the: 'NA-001' }]);
    let duplicateError: unknown;
    try {
      await addImport.service.importExcel(buffer, true, true, 'add');
    } catch (error) {
      duplicateError = error;
    }
    expect(duplicateError).toBeInstanceOf(BadRequestException);
    if (!(duplicateError instanceof BadRequestException)) {
      throw new Error('Expected duplicate import to fail with a client error.');
    }
    expect(duplicateError.getResponse()).toMatchObject({
      message: expect.stringContaining('đã tồn tại'),
      errors: [expect.stringContaining('NA-001')],
    });
    expect(
      addImport.client.query.mock.calls.some(([statement]) =>
        statement.includes('INSERT INTO "public"."thuc_the_diem_den"'),
      ),
    ).toBe(false);

    const updateImport = makeImportService([{ id: 41, ma_thuc_the: 'NA-001' }]);
    await expect(
      updateImport.service.importExcel(buffer, true, true, 'update'),
    ).resolves.toMatchObject({
      createdDestinations: 1,
      updatedDestinations: 1,
    });
    const updateStatement = updateImport.client.query.mock.calls.find(
      ([statement]) =>
        statement.includes('INSERT INTO "public"."thuc_the_diem_den"'),
    );
    expect(updateStatement?.[0]).toContain('ON CONFLICT ("id") DO UPDATE SET');
    expect(updateImport.insertValues[0]).toEqual(['NA-001', 'Tên mới', 41]);
    expect(updateStatement?.[0]).not.toContain('"mo_ta_ngan"');
    expect(updateImport.insertValues[1]).toEqual([
      'NA-002',
      'Điểm mới',
      'Mô tả mới',
    ]);
  });

  it('recognizes every provided destination field label during Excel import', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const fields = [
      ['Mã thực thể', 'ma_thuc_the'],
      ['Mã cha', 'ma_cha'],
      ['Cấp độ', 'cap_do'],
      ['Tên tiếng Việt', 'ten_tieng_viet'],
      ['Tên gọi khác', 'ten_goi_khac'],
      ['Tên tiếng Anh', 'ten_tieng_anh'],
      ['Loại thực thể', 'loai_thuc_the'],
      ['Vĩ độ', 'vi_do'],
      ['Kinh độ', 'kinh_do'],
      ['Diện tích (m²)', 'dien_tich'],
      ['Ranh giới GeoJSON', 'ranh_gioi_geojson'],
      ['Cấp tầng', 'cap_tang'],
      ['Mô tả chung', 'mo_ta_chung'],
      ['Lịch sử', 'lich_su'],
      ['Giá trị nổi bật', 'gia_tri_noi_bat'],
      ['Truyền thuyết', 'truyen_thuyet'],
      ['Giá trị kiến trúc', 'gia_tri_kien_truc'],
      ['Giá trị tâm linh', 'gia_tri_tam_linh'],
      ['Giá trị cảnh quan', 'gia_tri_canh_quan'],
      ['Giá trị giáo dục', 'gia_tri_giao_duc'],
      ['Giá trị du lịch', 'gia_tri_du_lich'],
      ['Thời gian mở cửa', 'thoi_gian_mo_cua'],
      ['Giá vé riêng', 'gia_ve_rieng'],
      ['Thời gian tham quan trung bình', 'thoi_gian_tham_quan_tb'],
      ['Thứ tự tham quan', 'thu_tu_tham_quan'],
      ['Sức chứa', 'suc_chua'],
      ['Đối tượng khách phù hợp', 'doi_tuong_khach_phu_hop'],
      ['Tiếp cận người khuyết tật', 'tiep_can_khuyet_tat'],
      ['Lưu ý an toàn', 'luu_y_an_toan'],
      ['Khuyến cáo', 'khuyen_cao'],
      ['Điểm check-in', 'diem_check_in'],
      ['Thời điểm tham quan đẹp nhất', 'thoi_diem_tham_quan_dep_nhat'],
      ['Nội dung thuyết minh', 'noi_dung_thuyet_minh'],
      ['Từ khóa', 'tu_khoa'],
      ['Từ khóa tiếng Anh', 'tu_khoa_en'],
      ['Danh sách FAQ', 'danh_sach_faq'],
      ['Câu chuyện kể', 'cau_chuyen_ke'],
      ['Chất lượng hình ảnh', 'chat_luong_hinh_anh'],
      ['Chất lượng video', 'chat_luong_video'],
      ['Có Panorama 360', 'has_panorama_360'],
      ['Có Audio Guide', 'has_audio_guide'],
      ['Đối tượng liên quan', 'obj_lien_quan'],
      ['Tiện ích liên quan', 'amenity_lien_quan'],
      ['Nguồn thông tin', 'nguon_thong_tin'],
      ['Mức độ tin cậy', 'muc_do_tin_cay'],
      ['Người khảo sát', 'nguoi_khao_sat'],
      ['Ngày khảo sát', 'ngay_khao_sat'],
      ['Phiên bản dữ liệu', 'version_data'],
    ] as const;
    const columns = [
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'id',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: "nextval('thuc_the_diem_den_id_seq'::regclass)",
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      ...fields.map(([, columnName]) => ({
        tableName: 'thuc_the_diem_den',
        columnName,
        dataType: 'text',
        udtName: 'text',
        isNullable: columnName === 'loai_thuc_the' || columnName === 'ten_tieng_viet'
          ? 'NO' as const
          : 'YES' as const,
        columnDefault: null,
        isIdentity: 'NO' as const,
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      })),
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'ten_khac',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'YES' as const,
        columnDefault: null,
        isIdentity: 'NO' as const,
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const client = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('INSERT INTO "public"."thuc_the_diem_den"')) {
          return { rows: [{ id: 1 }], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('information_schema.tables')) {
          return { rows: [{ tableName: 'thuc_the_diem_den' }] };
        }
        if (statement.includes('pg_constraint')) return { rows: [] };
        if (statement.includes('information_schema.columns')) {
          return { rows: columns };
        }
        return { rows: [] };
      }),
      connect: vi.fn(async () => client),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('mau_1b_khu_vuc');
    worksheet.addRow(fields.map(([label]) => label));
    worksheet.addRow(fields.map(([, columnName]) => `value-${columnName}`));

    const result = await service.importExcel(
      Buffer.from(await workbook.xlsx.writeBuffer()),
    );

    expect(result.tables).toEqual([
      { tableName: 'thuc_the_diem_den', rowCount: 1 },
    ]);
    expect(result.warnings).toEqual([]);
    const insert = client.query.mock.calls.find(([statement]) =>
      statement.includes('INSERT INTO "public"."thuc_the_diem_den"'),
    );
    expect(insert?.[1]).toHaveLength(fields.length);
    for (const [, columnName] of fields) {
      expect(insert?.[0]).toContain(`"${columnName}"`);
    }
  });

  it('keeps parent codes when ma_cha is a text column', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const columns = [
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'id',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: "nextval('thuc_the_diem_den_id_seq'::regclass)",
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'ma_thuc_the',
        dataType: 'character varying',
        udtName: 'varchar',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'ma_cha',
        dataType: 'character varying',
        udtName: 'varchar',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'cap_do',
        dataType: 'character varying',
        udtName: 'varchar',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'loai_thuc_the',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        tableName: 'thuc_the_diem_den',
        columnName: 'ten_tieng_viet',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    let nextId = 0;
    const client = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('INSERT INTO "public"."thuc_the_diem_den"')) {
          return { rows: [{ id: ++nextId }], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('information_schema.tables')) {
          return { rows: [{ tableName: 'thuc_the_diem_den' }] };
        }
        if (statement.includes('pg_constraint')) return { rows: [] };
        if (statement.includes('information_schema.columns')) {
          return { rows: columns };
        }
        return { rows: [] };
      }),
      connect: vi.fn(async () => client),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('mau_1b_khu_vuc');
    worksheet.addRow([
      'Mã thực thể',
      'Mã cha',
      'Cấp độ',
      'Loại thực thể',
      'Tên tiếng Việt',
    ]);
    worksheet.addRow(['ROOT', null, 'zone', 'Điểm đến', 'Khu vực gốc']);
    worksheet.addRow(['CHILD', 'ROOT', 'sub-zone', 'Điểm tham quan', 'Khu vực con']);

    await service.importExcel(Buffer.from(await workbook.xlsx.writeBuffer()));

    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."thuc_the_diem_den"'),
      ['CHILD', 'ROOT', 'sub-zone', 'Điểm tham quan', 'Khu vực con'],
    );
    expect(
      client.query.mock.calls.some(([statement]) =>
        statement.includes('SELECT "id" FROM "public"."thuc_the_diem_den"'),
      ),
    ).toBe(false);
  });

  it('imports matching columns into the main and related tables', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');

    const parentColumns = [
      {
        columnName: 'ma_phan_khu',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: "nextval('phan_khu_id_seq'::regclass)",
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      {
        columnName: 'ten_phan_khu',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        columnName: 'dien_tich',
        dataType: 'numeric',
        udtName: 'numeric',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const childColumns = [
      {
        columnName: 'ma_gia_tri',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: "nextval('gia_tri_phan_khu_id_seq'::regclass)",
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: true,
      },
      {
        columnName: 'ma_phan_khu',
        dataType: 'integer',
        udtName: 'int4',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
      {
        columnName: 'gia_tri_giao_duc',
        dataType: 'text',
        udtName: 'text',
        isNullable: 'YES',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    const client = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('INSERT INTO "public"."phan_khu"')) {
          return { rows: [{ ma_phan_khu: 42 }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('information_schema.tables')) {
          return {
            rows: [
              { tableName: 'phan_khu' },
              { tableName: 'gia_tri_phan_khu' },
            ],
          };
        }
        if (statement.includes('pg_constraint')) {
          return {
            rows: [
              {
                constraintName: 'gia_tri_phan_khu_ma_phan_khu_fkey',
                childTable: 'gia_tri_phan_khu',
                childColumn: 'ma_phan_khu',
                parentTable: 'phan_khu',
                parentColumn: 'ma_phan_khu',
              },
            ],
          };
        }
        if (statement.includes('information_schema.columns')) {
          return {
            rows: [
              ...parentColumns.map((column) => ({
                tableName: 'phan_khu',
                ...column,
              })),
              ...childColumns.map((column) => ({
                tableName: 'gia_tri_phan_khu',
                ...column,
              })),
            ],
          };
        }
        return { rows: [] };
      }),
      connect: vi.fn(async () => client),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('phan_khu');
    worksheet.addRow([
      'Mã khu vực',
      'Tên khu vực\n[ten_phan_khu]',
      'Diện tích (m²)',
      'Giá trị giáo dục',
      'Cột không tồn tại',
    ]);
    worksheet.addRow([
      42,
      'Khu vực thử nghiệm',
      1200,
      'Giáo dục truyền thống',
      'bỏ qua',
    ]);
    worksheet.addRow([
      43,
      'Khu vực thử nghiệm 2',
      500,
      'Giáo dục địa phương',
      null,
    ]);
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

    const result = await service.importExcel(buffer);

    expect(result.totalRows).toBe(4);
    expect(result.tables).toEqual([
      { tableName: 'phan_khu', rowCount: 2 },
      { tableName: 'gia_tri_phan_khu', rowCount: 2 },
    ]);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings.some((warning) => warning.includes('Cột không tồn tại'))).toBe(true);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining(
        'ON CONFLICT ("ma_phan_khu") DO UPDATE SET "ten_phan_khu" = EXCLUDED."ten_phan_khu", "dien_tich" = EXCLUDED."dien_tich"',
      ),
      [42, 'Khu vực thử nghiệm', 1200],
    );
    expect(
      client.query.mock.calls.some(([statement]) =>
        statement.includes('DEFAULT VALUES'),
      ),
    ).toBe(false);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining(
        'INSERT INTO "public"."gia_tri_phan_khu"',
      ),
      ['Giáo dục truyền thống', 42],
    );
    expect(client.release).toHaveBeenCalledOnce();
  });

  it('maps related tables when the database has no declared foreign keys', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');

    const metadata = (
      tableName: string,
      columnName: string,
      dataType: string,
      options: Partial<{
        nullable: 'YES' | 'NO';
        defaultValue: string;
        primaryKey: boolean;
      }> = {},
    ) => ({
      tableName,
      columnName,
      dataType,
      udtName: dataType === 'integer' ? 'int4' : dataType,
      isNullable: options.nullable ?? 'YES',
      columnDefault: options.defaultValue ?? null,
      isIdentity: 'NO',
      isGenerated: 'NEVER',
      isPrimaryKey: options.primaryKey ?? false,
    });
    const columns = [
      metadata('thuc_the_diem_den', 'id', 'integer', {
        nullable: 'NO',
        defaultValue: "nextval('thuc_the_diem_den_id_seq'::regclass)",
        primaryKey: true,
      }),
      metadata('thuc_the_diem_den', 'ma_thuc_the', 'character varying'),
      metadata('thuc_the_diem_den', 'loai_thuc_the', 'text', {
        nullable: 'NO',
      }),
      metadata('thuc_the_diem_den', 'ten_tieng_viet', 'text', {
        nullable: 'NO',
      }),
      metadata('noi_dung_thuc_the', 'id', 'integer', {
        nullable: 'NO',
        defaultValue: "nextval('noi_dung_thuc_the_id_seq'::regclass)",
        primaryKey: true,
      }),
      metadata('noi_dung_thuc_the', 'ma_thuc_the', 'integer', {
        nullable: 'NO',
      }),
      metadata('noi_dung_thuc_the', 'lich_su_hinh_thanh', 'text'),
    ];
    const client = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('INSERT INTO "public"."thuc_the_diem_den"')) {
          return { rows: [{ id: 17 }], rowCount: 1 };
        }
        return { rows: [{ id: 18 }], rowCount: 1 };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (statement: string) => {
        if (statement.includes('information_schema.tables')) {
          return {
            rows: [
              { tableName: 'thuc_the_diem_den' },
              { tableName: 'noi_dung_thuc_the' },
            ],
          };
        }
        if (statement.includes('pg_constraint')) return { rows: [] };
        if (statement.includes('information_schema.columns')) {
          return { rows: columns };
        }
        return { rows: [] };
      }),
      connect: vi.fn(async () => client),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('mau_1b_khu_vuc');
    worksheet.addRow([
      'Mã thực thể',
      'Tên tiếng Việt',
      'Loại thực thể',
      'Lịch sử',
    ]);
    worksheet.addRow([
      'ENTITY-1',
      'Khu vực thử nghiệm',
      'Điểm đến',
      'Lịch sử thử nghiệm',
    ]);
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

    const result = await service.importExcel(buffer);

    expect(result.tables).toEqual([
      { tableName: 'thuc_the_diem_den', rowCount: 1 },
      { tableName: 'noi_dung_thuc_the', rowCount: 1 },
    ]);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."noi_dung_thuc_the"'),
      ['Lịch sử thử nghiệm', 17],
    );
  });
});

describe('TestService digital library', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns filtered database records with category counts and paging', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const entry = {
      id: 42,
      code: 'NA-DD-01-Z01',
      name: 'Khu vực Quê Nội - Làng Sen',
      englishName: null,
      parentName: 'Khu di tích Kim Liên',
      category: 'Khu tưởng niệm - tham quan',
      level: 'zone',
      imageUrl: '/media-files/csdl-vhttdl/diem-du-lich/lang-sen.jpg',
      address: null,
      latitude: '18.6815',
      longitude: '105.5662',
      summary: 'Di tích Làng Sen',
      history: null,
      highlight: null,
      bestTime: null,
      eventDates: null,
    };
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [entry] })
        .mockResolvedValueOnce({
          rows: [{ value: 'Khu tưởng niệm - tham quan', count: '2' }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(service.getLibrary('Lang', 'Khu tưởng niệm - tham quan', 2))
      .resolves.toEqual({
        entries: [entry],
        categories: [
          { value: 'Khu tưởng niệm - tham quan', count: 2 },
        ],
        total: 1,
        page: 2,
        pageSize: 12,
      });

    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('r.name ILIKE $1'),
      ['%Lang%', 'Khu tưởng niệm - tham quan'],
    );
    expect(pool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('LIMIT $3 OFFSET $4'),
      ['%Lang%', 'Khu tưởng niệm - tham quan', 12, 12],
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."vhttdl_le_hoi" h',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."vhttdl_su_kien_van_hoa" e',
    );
  });

  it('filters festival records and exposes their dates as library metadata', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const festival = {
      id: 76,
      code: 'API-VHTTDL-LH-76',
      name: 'Lễ hội thử nghiệm',
      englishName: null,
      parentName: null,
      category: 'Lễ hội',
      level: 'Hồ sơ lễ hội',
      imageUrl: '/media-files/csdl-vhttdl/le-hoi/dencuong.jpg',
      address: 'Xã Kim Liên',
      latitude: null,
      longitude: null,
      summary: 'Mô tả lễ hội.',
      history: null,
      highlight: null,
      bestTime: null,
      eventDates: '01/05/2026 - 03/05/2026',
    };
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [festival] })
        .mockResolvedValueOnce({
          rows: [{ value: 'Lễ hội', count: '8' }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(service.getLibrary('', 'Lễ hội', 1)).resolves.toMatchObject({
      entries: [festival],
      categories: [{ value: 'Lễ hội', count: 8 }],
      total: 1,
      page: 1,
      pageSize: 12,
    });
    expect(pool.query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('r.category = $1'),
      ['Lễ hội'],
    );
    expect(pool.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('r."eventDates"'),
      ['Lễ hội', 12, 0],
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'vhttdl_le_hoi'",
    );
  });

  it('returns saved coordinates for cultural-event library records', async () => {
    vi.stubEnv('DB_PASSWORD', 'test-password');
    const event = {
      id: 76,
      code: 'API-VHTTDL-SK-76',
      name: 'Sự kiện thử nghiệm',
      englishName: null,
      parentName: null,
      category: 'Sự kiện văn hóa',
      level: 'Hồ sơ sự kiện',
      imageUrl: '/media-files/csdl-vhttdl/su-kien-van-hoa/example.jpg',
      address: 'Thành phố Vinh',
      latitude: '18.67190000',
      longitude: '105.66940000',
      summary: 'Mô tả sự kiện.',
      history: null,
      highlight: null,
      bestTime: null,
      eventDates: null,
    };
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [event] })
        .mockResolvedValueOnce({
          rows: [{ value: 'Sự kiện văn hóa', count: '1' }],
        }),
    };
    const service = new TestService();
    Reflect.set(service, 'pool', pool);

    await expect(
      service.getLibrary('', 'Sự kiện văn hóa', 1),
    ).resolves.toMatchObject({
      entries: [expect.objectContaining({
        latitude: '18.67190000',
        longitude: '105.66940000',
        imageUrl: '/media-files/csdl-vhttdl/su-kien-van-hoa/example.jpg',
      })],
      total: 1,
    });
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'e.vi_do::text AS latitude',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      'e.kinh_do::text AS longitude',
    );
    expect(pool.query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'",
    );
  });
});

