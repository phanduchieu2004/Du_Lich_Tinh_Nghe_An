import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import ExcelJS from 'exceljs';
import {
  AdminAuthController,
  AdminManagementController,
  AdminPageController,
  AdminSessionGuard,
} from './quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from './quan-tri-xac-thuc-dich-vu.js';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { configureViews } from '../cau-hinh-giao-dien.js';
import { TestService } from '../test/kiem-thu-dich-vu.js';

const EXPECTED_EXCEL_CELL_BORDER = {
  top: { style: 'thin', color: { argb: 'FFB7B7B7' } },
  right: { style: 'thin', color: { argb: 'FFB7B7B7' } },
  bottom: { style: 'thin', color: { argb: 'FFB7B7B7' } },
  left: { style: 'thin', color: { argb: 'FFB7B7B7' } },
};

describe('AdminAuthController role switching', () => {
  let app: INestApplication;
  const emptyEngagement = {
    totals: {
      likeCount: 0,
      ratingCount: 0,
      averageRating: null,
      commentCount: 0,
      visitCount: 0,
      uniqueVisitors: 0,
      pinCount: 0,
    },
    timeline: [],
    ratingsByScore: [],
    areas: [],
    destinations: [],
    festivals: [],
    seasons: [],
    accounts: [],
  };
  const adminAuthService = {
    login: vi.fn().mockResolvedValue({
      token: 'admin-session-token',
      email: 'admin@example.com',
    }),
    getAdminForRequest: vi.fn().mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      displayName: 'Administrator',
      avatarUrl: null,
    }),
    updateOwnProfile: vi.fn().mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      displayName: 'Administrator',
      avatarUrl: null,
    }),
    getStatistics: vi.fn().mockResolvedValue({
      period: 'month',
      summary: {
        locations: 7,
        activeLocations: 5,
        media: 10,
        activeMedia: 9,
        users: 6,
        activeUsers: 5,
      },
      overview: {
        areas: { total: 2, active: 1 },
        destinations: { total: 5, active: 4 },
        festivals: { total: 4, active: 3 },
        users: { total: 6, active: 5 },
      },
      locationLevels: [{ level: 'point', total: 5, active: 4 }],
      mediaTypes: [{ type: 'image', total: 8, active: 7 }],
      userRegistrations: [{ month: '2025-01', total: 3 }],
      engagement: emptyEngagement,
    }),
    getStatisticsInteractions: vi.fn().mockResolvedValue({
      period: 'month',
      type: 'rating',
      page: 1,
      pageSize: 50,
      total: 1,
      rows: [
        {
          id: 'rating-1',
          type: 'rating',
          accountId: 'user-1',
          accountName: 'Nguyễn An',
          targetName: 'Khu du lịch mẫu',
          rating: 5,
          content: null,
          occurredAt: '2026-12-01T10:00:00.000Z',
        },
      ],
    }),
  };
  const databaseEditorService = {
    getRows: vi.fn().mockResolvedValue({
      columns: [{ columnName: 'ma_thuc_the' }],
      primaryKey: ['id'],
      rows: [],
      total: 0,
      pageSize: 50,
    }),
    getAdminExcelTable: vi.fn().mockResolvedValue({
      columns: [{ columnName: 'ma_thuc_the' }],
      rows: [],
    }),
    getAdminTourismRows: vi.fn().mockResolvedValue({
      category: 'destinations',
      rows: [],
      parent: null,
      total: 0,
      page: 1,
      pageSize: 50,
    }),
    importExcel: vi.fn().mockResolvedValue({
      totalRows: 2,
      tables: [{ tableName: 'thuc_the_diem_den', rowCount: 2 }],
      warnings: [],
    }),
  };
  const placeEditorService = {
    getEditor: vi.fn().mockResolvedValue({ groups: [] }),
  };

  beforeEach(async () => {
    databaseEditorService.getRows.mockResolvedValue({
      columns: [{ columnName: 'ma_thuc_the' }],
      primaryKey: ['id'],
      rows: [],
      total: 0,
      pageSize: 50,
    });
    databaseEditorService.getAdminExcelTable.mockResolvedValue({
      columns: [{ columnName: 'ma_thuc_the' }],
      rows: [],
    });
    databaseEditorService.getAdminTourismRows.mockResolvedValue({
      category: 'destinations',
      rows: [],
      parent: null,
      total: 0,
      page: 1,
      pageSize: 50,
    });
    databaseEditorService.importExcel.mockResolvedValue({
      totalRows: 2,
      tables: [{ tableName: 'thuc_the_diem_den', rowCount: 2 }],
      warnings: [],
    });
    adminAuthService.login.mockResolvedValue({
      token: 'admin-session-token',
      email: 'admin@example.com',
    });
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      displayName: 'Administrator',
      avatarUrl: null,
    });
    adminAuthService.getStatistics.mockResolvedValue({
      period: 'month',
      summary: {
        locations: 7,
        activeLocations: 5,
        media: 10,
        activeMedia: 9,
        users: 6,
        activeUsers: 5,
      },
      overview: {
        areas: { total: 2, active: 1 },
        destinations: { total: 5, active: 4 },
        festivals: { total: 4, active: 3 },
        users: { total: 6, active: 5 },
      },
      locationLevels: [{ level: 'point', total: 5, active: 4 }],
      mediaTypes: [{ type: 'image', total: 8, active: 7 }],
      userRegistrations: [{ month: '2025-01', total: 3 }],
      engagement: emptyEngagement,
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AdminAuthController,
        AdminManagementController,
        AdminPageController,
      ],
      providers: [
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: AdminPlaceEditorService, useValue: placeEditorService },
        { provide: TestService, useValue: databaseEditorService },
        AdminSessionGuard,
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureViews(app as NestExpressApplication);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('clears the user session cookie when an admin signs in', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/admin/login')
      .set('Cookie', `${UserAuthService.cookieName}=user-session-token`)
      .send({ email: 'admin@example.com', password: 'strong-password' })
      .expect(201, { ok: true });

    const cookies = response.headers['set-cookie'] as string[];
    expect(
      cookies.find((cookie) =>
        cookie.startsWith(`${UserAuthService.cookieName}=`),
      ),
    ).toContain('Expires=');
    expect(
      cookies.find((cookie) =>
        cookie.startsWith(`${AdminAuthService.cookieName}=`),
      ),
    ).toContain('admin-session-token');
  });

  it('renders the shared admin navigation on the dashboard', async () => {
    await request(app.getHttpServer())
      .get('/admin')
      .expect(200)
      .expect(/data-site-navigation/)
      .expect(/class="admin-explore-menu"/)
      .expect(/Khám phá/)
      .expect(/class="dashboard-statistics-link" href="\/admin\/statistics"/)
      .expect(/data-site-i18n="admin.dashboard.description"/)
      .expect(/data-site-i18n="admin.notifications.heading"/)
      .expect(/href="\/admin\/languages"[^>]*>Quản lý ngôn ngữ/)
      .expect(/data-tab="database"/)
      .expect(/data-tab="tourism"/)
      .expect(/Dữ liệu du lịch/)
      .expect(/Quản lý khu du lịch/)
      .expect(/data-tourism-category="destinations"/)
      .expect(/data-tourism-category="festivals"/)
      .expect(/data-tourism-category="area-manager-review"/)
      .expect(/id="area-manager-review-panel"/)
      .expect(/id="review-status"/)
      .expect(/id="review-requests"/)
      .expect(/Thay đổi chỉ được ghi vào CSDL sau khi duyệt/)
      .expect(/id="tourism-rows"/)
      .expect(/data-admin-notifications/)
      .expect(/data-admin-notifications-badge/)
      .expect(/data-admin-notifications-list/)
      .expect(/href="\/admin#area-manager-review"/)
      .expect(/id="tourism-add-destination"/)
      .expect(/id="tourism-add-festival"/)
      .expect(/id="destination-survey-form"/)
      .expect(/data-survey-language="en"/)
      .expect(/data-survey-language="lo"/)
      .expect(/data-survey-tab="artifacts"/)
      .expect(/data-survey-tab="amenities"/)
      .expect(/data-survey-tab="figures"/)
      .expect(/data-survey-tab="media"/)
      .expect(/id="tourism-excel-template"/)
      .expect(/id="tourism-excel-export"/)
      .expect(/id="tourism-actions-summary"/)
      .expect(/class="tourism-actions-disclosure" id="tourism-actions"/)
      .expect(/id="tourism-export-selected"/)
      .expect(/id="tourism-excel-add"/)
      .expect(/id="tourism-excel-update"/)
      .expect(/id="tourism-excel-import"/)
      .expect(/src="\/js\/quan-tri-du-lich.js"/)
      .expect(/data-database-locale="vi"/)
      .expect(/data-database-locale="en"/)
      .expect(/data-database-locale="lo"/)
      .expect(/id="database-table-list"/)
      .expect(/id="database-record-dialog"/)
      .expect(/id="database-record-fields"/)
      .expect((response) => {
        expect(response.text).not.toContain('data-database-record-locale');
      })
      .expect(/src="\/js\/quan-tri-co-so-du-lieu.js"/)
      .expect((response) => {
        expect(response.text).not.toContain('databaseUpdateButton');
        expect(response.text).not.toContain('database-record-picker');
      })
      .expect(/data-dashboard-stat="areasTotal"/)
      .expect(/data-dashboard-stat="destinationsTotal"/)
      .expect(/data-dashboard-stat="festivalsTotal"/)
      .expect(/data-dashboard-stat="usersTotal"/)
      .expect(/data-dashboard-status="festivals"/)
      .expect(
        /class="admin-summary-card" data-summary-kind="areas" href="\/admin\/statistics\?tab=areas"/,
      )
      .expect(
        /class="admin-summary-card" data-summary-kind="destinations" href="\/admin\/statistics\?tab=destinations"/,
      )
      .expect(
        /class="admin-summary-card" data-summary-kind="festivals" href="\/admin\/statistics\?tab=festivals"/,
      )
      .expect(
        /class="admin-summary-card" data-summary-kind="users" href="\/admin\/statistics\?tab=accounts"/,
      )
      .expect(/data-tab="media"/)
      .expect(/data-tab="handbooks"/)
      .expect(
        /data-dashboard-manager="media" data-manager-src="\/media\?embed=1"/,
      )
      .expect(
        /data-dashboard-manager="handbooks" data-manager-src="\/cam-nang\/quan-ly\?embed=1"/,
      )
      .expect((response) => {
        const navigation = response.text.match(
          /<nav class="main-nav"[^>]*>([\s\S]*?)<\/nav>/,
        )?.[1];
        expect(navigation).toBeDefined();
        expect(navigation).toContain('/bat-dau-hanh-trinh');
        expect(navigation).toContain('/le-hoi');
        expect(navigation).toContain(
          '/bat-dau-hanh-trinh?group=services#journeyBuilder',
        );
        expect(navigation).toContain('/kham-pha?section=media');
        expect(navigation).toContain('/vr360');
        expect(navigation).not.toContain('href="/media"');
        expect(navigation).not.toContain('href="/cam-nang/quan-ly"');
      })
      .expect(/id="user-form"/)
      .expect(/data-tab="area-managers"/)
      .expect(/id="area-manager-account-form"/)
      .expect(/id="area-manager-account-rows"/)
      .expect(/<th>Email<\/th><th>Chức vụ<\/th>/)
      .expect(/id="area-manager-accounts-prev"/)
      .expect(/id="area-manager-accounts-page"/)
      .expect(/id="area-manager-accounts-next"/)
      .expect(/href="\/css\/khu-vuc-quan-ly.css"/)
      .expect(/Quản lý khu vực/)
      .expect(/data-nationality-picker/)
      .expect(/name="nationalityCode"/)
      .expect(/id="usersNationalityHeading">Quốc tịch<\/th>/)
      .expect(/id="nationality-options-data"/)
      .expect(/src="\/js\/bo-chon-quoc-tich.js"/)
      .expect(/data-tab="users"/)
      .expect(/id="database"/)
      .expect((response) => {
        expect(response.text).not.toContain('data-tab="regions"');
        expect(response.text).not.toContain('id="region-form"');
      })
      .expect(/id="adminLogoutButton"/);
  });

  it('renders the language management page for administrators', async () => {
    await request(app.getHttpServer())
      .get('/admin/languages')
      .expect(200)
      .expect(/Quản lý ngôn ngữ/)
      .expect(/id="translationRows"/)
      .expect(/Nút bấm/)
      .expect(/Tiếng Lào/);
  });

  it('renders the administrator profile editor', async () => {
    await request(app.getHttpServer())
      .get('/admin/account')
      .expect(200)
      .expect(/data-profile-role="admin"/)
      .expect(/data-profile-endpoint="\/api\/admin\/profile"/)
      .expect(/name="displayName"/);
  });

  it('returns administrator identity for the shared navigation', async () => {
    await request(app.getHttpServer()).get('/api/admin/session').expect(200, {
      email: 'admin@example.com',
      displayName: 'Administrator',
      avatarUrl: null,
    });
  });

  it('passes a destination folder parent to the tourism rows service', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/tourism/destinations?parentId=42&page=2&q=Kim')
      .set('X-Admin-Request', '1')
      .expect(200);

    expect(databaseEditorService.getAdminTourismRows).toHaveBeenCalledWith(
      'destinations',
      'Kim',
      2,
      42,
    );
  });

  it('requires an administrator request header before updating a profile', async () => {
    await request(app.getHttpServer())
      .patch('/api/admin/profile')
      .send({
        displayName: 'Administrator',
        email: 'admin@example.com',
      })
      .expect(403);
    expect(adminAuthService.updateOwnProfile).not.toHaveBeenCalled();
  });

  it('updates the authenticated administrator profile with the required request header', async () => {
    await request(app.getHttpServer())
      .patch('/api/admin/profile')
      .set('X-Admin-Request', '1')
      .field('displayName', 'Administrator')
      .field('email', 'admin@example.com')
      .expect(200, {
        id: 'admin-1',
        email: 'admin@example.com',
        displayName: 'Administrator',
        avatarUrl: null,
      });

    expect(adminAuthService.updateOwnProfile).toHaveBeenCalledWith(
      'admin-1',
      expect.objectContaining({
        displayName: 'Administrator',
        email: 'admin@example.com',
      }),
      undefined,
    );
  });

  it('downloads the multi-table Excel template', async () => {
    const columns = [
      {
        columnName: 'ten_tieng_viet',
        dataType: 'text',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    databaseEditorService.getAdminExcelTable.mockResolvedValue({
      columns,
      rows: [],
    });
    const response = await request(app.getHttpServer())
      .get('/api/admin/tourism/excel/template')
      .expect(200)
      .expect(
        'content-type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
      .buffer(true)
      .parse((result, callback) => {
        const chunks: Buffer[] = [];
        result.on('data', (chunk: Buffer) => chunks.push(chunk));
        result.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .expect((result) => {
        expect(result.headers['content-disposition']).toContain(
          'mau-nhap-du-lich-nghe-an.xlsx',
        );
      });
    expect(databaseEditorService.getAdminExcelTable).toHaveBeenCalledWith(
      'thuc_the_diem_den',
      false,
    );
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    const worksheet = workbook.getWorksheet('thuc_the_diem_den');
    expect(worksheet?.getCell(1, 1).value).toBe('Tên tiếng Việt');
    expect(worksheet?.getCell(1, 1).font.color?.argb).toBe('FF000000');
    expect(worksheet?.getCell(1, 1).fill).toMatchObject({
      fgColor: { argb: 'FFFFFFFF' },
    });
    expect(worksheet?.getCell(1, 1).border).toMatchObject(
      EXPECTED_EXCEL_CELL_BORDER,
    );
    expect(worksheet?.getCell(2, 1).border).toMatchObject(
      EXPECTED_EXCEL_CELL_BORDER,
    );
    expect(worksheet?.getCell(2, 1).alignment.vertical).toBe('middle');
    expect(worksheet?.getCell(2, 1).alignment.wrapText).not.toBe(true);
    expect(worksheet?.properties.defaultRowHeight).toBe(20);
    expect(worksheet?.getRow(1).height).toBe(24);
    expect(worksheet?.getColumn(1).width).toBeGreaterThan(14);
    const columnMapping = workbook.getWorksheet('_excel_column_mapping');
    expect(columnMapping?.state).toBe('veryHidden');
    expect(columnMapping?.getCell(2, 1).value).toBe('thuc_the_diem_den');
    expect(columnMapping?.getCell(2, 2).value).toBe(1);
    expect(columnMapping?.getCell(2, 3).value).toBe('ten_tieng_viet');
  });

  it('exports records with one-line cells and the same Vietnamese-only styling', async () => {
    const columns = [
      {
        columnName: 'ten_tieng_viet',
        dataType: 'text',
        isNullable: 'NO',
        columnDefault: null,
        isIdentity: 'NO',
        isGenerated: 'NEVER',
        isPrimaryKey: false,
      },
    ];
    databaseEditorService.getAdminExcelTable.mockResolvedValue({
      columns,
      rows: [
        {
          ten_tieng_viet:
            'Khu du lịch mẫu có nội dung dài được giữ trên một dòng trong ô Excel',
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get('/api/admin/tourism/excel/export/destinations')
      .expect(200)
      .buffer(true)
      .parse((result, callback) => {
        const chunks: Buffer[] = [];
        result.on('data', (chunk: Buffer) => chunks.push(chunk));
        result.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    const worksheet = workbook.getWorksheet('thuc_the_diem_den');
    expect(worksheet?.getCell(1, 1).value).toBe('Tên tiếng Việt');
    expect(worksheet?.getCell(1, 1).font.color?.argb).toBe('FF000000');
    expect(worksheet?.getCell(1, 1).fill).toMatchObject({
      fgColor: { argb: 'FFFFFFFF' },
    });
    expect(worksheet?.getCell(2, 1).value).toBe(
      'Khu du lịch mẫu có nội dung dài được giữ trên một dòng trong ô Excel',
    );
    expect(worksheet?.getCell(2, 1).font.color?.argb).toBe('FF000000');
    expect(worksheet?.getCell(2, 1).fill).toMatchObject({
      fgColor: { argb: 'FFFFFFFF' },
    });
    expect(worksheet?.getCell(1, 1).border).toMatchObject(
      EXPECTED_EXCEL_CELL_BORDER,
    );
    expect(worksheet?.getCell(2, 1).border).toMatchObject(
      EXPECTED_EXCEL_CELL_BORDER,
    );
    expect(worksheet?.getCell(2, 1).alignment.vertical).toBe('middle');
    expect(worksheet?.getCell(2, 1).alignment.wrapText).not.toBe(true);
    expect(worksheet?.properties.defaultRowHeight).toBe(20);
    expect(worksheet?.getRow(1).height).toBe(24);
  });

  it('exports selected destinations with every import workbook sheet', async () => {
    databaseEditorService.getAdminExcelTable.mockResolvedValue({
      columns: [
        {
          columnName: 'ten_tieng_viet',
          dataType: 'text',
          isNullable: 'NO',
          columnDefault: null,
          isIdentity: 'NO',
          isGenerated: 'NEVER',
          isPrimaryKey: false,
        },
      ],
      rows: [
        { id: 42, ten_tieng_viet: 'Khu đã chọn', ma_thuc_the: 'NA-42' },
        {
          id: 43,
          ten_tieng_viet: 'Điểm con',
          ma_thuc_the: 'NA-42-01',
          ma_cha: 'NA-42',
        },
      ],
    });
    const response = await request(app.getHttpServer())
      .get('/api/admin/tourism/excel/export/destinations?ids=42')
      .expect(200)
      .buffer(true)
      .parse((result, callback) => {
        const chunks: Buffer[] = [];
        result.on('data', (chunk: Buffer) => chunks.push(chunk));
        result.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    expect(
      workbook.worksheets
        .filter((sheet) => sheet.name !== '_excel_column_mapping')
        .map((sheet) => sheet.name),
    ).toEqual([
      'thuc_the_diem_den',
      'noi_dung_chi_tiet',
      'hien_vat',
      'tien_ich',
      'chi_tiet_tien_ich',
      'danh_nhan',
      'chi_tiet_danh_nhan',
    ]);
    expect(
      workbook.getWorksheet('thuc_the_diem_den')?.getCell(2, 1).value,
    ).toBe('Khu đã chọn');
    expect(
      workbook.getWorksheet('thuc_the_diem_den')?.getCell(3, 1).value,
    ).toBe('Điểm con');
    expect(placeEditorService.getEditor).toHaveBeenCalledWith(42);
  });

  it('exports the complete statistics workbook for the selected period', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/admin/statistics/excel/export?period=year')
      .expect(200)
      .expect(
        'content-type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      )
      .buffer(true)
      .parse((result, callback) => {
        const chunks: Buffer[] = [];
        result.on('data', (chunk: Buffer) => chunks.push(chunk));
        result.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    const worksheet = workbook.getWorksheet('Tổng quan');
    expect(worksheet?.getCell(2, 1).alignment.vertical).toBe('middle');
    expect(worksheet?.getCell(2, 1).alignment.wrapText).not.toBe(true);
    expect(worksheet?.properties.defaultRowHeight).toBe(20);
    expect(worksheet?.getRow(1).height).toBe(24);
    expect(adminAuthService.getStatistics).toHaveBeenCalledWith('year');
  });

  it('exports a selected statistics record as a focused Excel report', async () => {
    adminAuthService.getStatistics.mockResolvedValueOnce({
      period: 'week',
      summary: {
        locations: 1,
        activeLocations: 1,
        media: 0,
        activeMedia: 0,
        users: 0,
        activeUsers: 0,
      },
      overview: {
        areas: { total: 0, active: 0 },
        destinations: { total: 1, active: 1 },
        festivals: { total: 0, active: 0 },
        users: { total: 0, active: 0 },
      },
      locationLevels: [],
      mediaTypes: [],
      userRegistrations: [],
      engagement: {
        ...emptyEngagement,
        destinations: [
          {
            id: '42',
            name: 'Bảo tàng Nghệ An',
            active: true,
            level: 'point',
            likeCount: 1,
            ratingCount: 2,
            averageRating: 4.5,
            commentCount: 3,
            visitCount: 4,
            uniqueVisitors: 2,
          },
        ],
      },
    });
    const response = await request(app.getHttpServer())
      .get(
        '/api/admin/statistics/excel/export-record?period=week&type=destinations&id=42',
      )
      .expect(200)
      .buffer(true)
      .parse((result, callback) => {
        const chunks: Buffer[] = [];
        result.on('data', (chunk: Buffer) => chunks.push(chunk));
        result.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    const worksheet = workbook.getWorksheet('Báo cáo chi tiết');
    let visitCount: unknown;
    worksheet?.eachRow((row) => {
      if (row.getCell(1).value === 'Lượt tham quan') {
        visitCount = row.getCell(2).value;
      }
    });

    expect(visitCount).toBe(4);
    expect(adminAuthService.getStatistics).toHaveBeenCalledWith('week');
  });

  it('imports an Excel workbook through the guarded tourism endpoint', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/tourism/excel/import')
      .set('X-Admin-Request', '1')
      .attach('file', Buffer.from('fake workbook'), 'tourism.xlsx')
      .expect(201, {
        totalRows: 2,
        tables: [{ tableName: 'thuc_the_diem_den', rowCount: 2 }],
        warnings: [],
      });
    expect(databaseEditorService.importExcel).toHaveBeenCalledWith(
      expect.any(Buffer),
      true,
      true,
      'add',
    );
  });

  it('passes update mode to the guarded tourism Excel importer', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/tourism/excel/import')
      .set('X-Admin-Request', '1')
      .field('mode', 'update')
      .attach('file', Buffer.from('fake workbook'), 'tourism.xlsx')
      .expect(201);
    expect(databaseEditorService.importExcel).toHaveBeenCalledWith(
      expect.any(Buffer),
      true,
      true,
      'update',
    );
  });

  it('renders the protected statistics page and navigation link', async () => {
    await request(app.getHttpServer())
      .get('/admin/statistics')
      .expect(200)
      .expect(/Thống kê hệ thống/)
      .expect(/href="\/admin\/statistics" aria-current="page"/)
      .expect(/id="locationPieChart"/)
      .expect(/id="mediaBarChart"/)
      .expect(/id="userLineChart"/)
      .expect(/data-statistics-tab="overview"/)
      .expect(/data-statistics-tab="areas"/)
      .expect(/data-statistics-tab="destinations"/)
      .expect(/data-statistics-tab="festivals"/)
      .expect(/data-statistics-tab="seasons"/)
      .expect(/data-statistics-tab="accounts"/)
      .expect(/id="engagementChart"/)
      .expect(/id="engagementTimelineChart"/)
      .expect(/id="statisticsPeriod"/)
      .expect(/option value="last-day">1 ngày \(24 giờ gần nhất\)<\/option>/)
      .expect(/option value="last-week">1 tuần \(7 ngày gần nhất\)<\/option>/)
      .expect(/id="statisticsExport"/)
      .expect(
        /data-summary-kind="locations" href="\/admin\/statistics\?tab=areas"/,
      )
      .expect(/data-summary-kind="media" href="\/media"/)
      .expect(
        /data-summary-kind="users" href="\/admin\/statistics\?tab=accounts"/,
      )
      .expect(
        /data-summary-kind="registrations" href="\/admin\/statistics#userLineChart"/,
      )
      .expect(/id="statisticsOverviewRatingStars"/)
      .expect(/id="statisticsOverviewRatingCount"/)
      .expect(/data-overview-interaction="like"/)
      .expect(/data-overview-interaction="rating"/)
      .expect(/data-overview-interaction="comment"/)
      .expect(/id="ratingDistributionChart"/)
      .expect(/id="areaStatisticsCards"/)
      .expect(/id="destinationStatisticsCards"/)
      .expect(/id="festivalStatisticsCards"/)
      .expect(/id="seasonStatisticsCards"/)
      .expect(/id="accountStatisticsCards"/)
      .expect(/data-record-pagination="areas"/)
      .expect(/data-record-pagination="destinations"/)
      .expect(/data-record-pagination="festivals"/)
      .expect(/data-record-pagination="seasons"/)
      .expect(/data-record-pagination="accounts"/)
      .expect(/data-chart-page="destinations"/)
      .expect(/id="statisticsDetailDialog"/)
      .expect(/id="statisticsDetailExport"/)
      .expect(/id="statisticsDetailExportStatus"/)
      .expect(/id="statisticsInteractionDialog"/)
      .expect(/id="statisticsRecordColumnChart"/)
      .expect(/id="statisticsRecordPieChart"/)
      .expect(/id="accountsStatisticsPage"/);
  });

  it('redirects unauthenticated visitors away from the statistics page', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValueOnce(null);
    await request(app.getHttpServer())
      .get('/admin/statistics')
      .expect(302)
      .expect('Location', '/admin/login');
  });

  it('serves statistics through the admin-only API', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/statistics')
      .expect(200)
      .expect({
        period: 'month',
        summary: {
          locations: 7,
          activeLocations: 5,
          media: 10,
          activeMedia: 9,
          users: 6,
          activeUsers: 5,
        },
        overview: {
          areas: { total: 2, active: 1 },
          destinations: { total: 5, active: 4 },
          festivals: { total: 4, active: 3 },
          users: { total: 6, active: 5 },
        },
        locationLevels: [{ level: 'point', total: 5, active: 4 }],
        mediaTypes: [{ type: 'image', total: 8, active: 7 }],
        userRegistrations: [{ month: '2025-01', total: 3 }],
        engagement: emptyEngagement,
      });
    expect(adminAuthService.getStatistics).toHaveBeenCalledWith('month');
  });

  it('passes the requested time period to the statistics service', async () => {
    adminAuthService.getStatistics.mockResolvedValueOnce({
      period: 'week',
      summary: {
        locations: 7,
        activeLocations: 5,
        media: 10,
        activeMedia: 9,
        users: 6,
        activeUsers: 5,
      },
      overview: {
        areas: { total: 2, active: 1 },
        destinations: { total: 5, active: 4 },
        festivals: { total: 4, active: 3 },
        users: { total: 6, active: 5 },
      },
      locationLevels: [],
      mediaTypes: [],
      userRegistrations: [],
      engagement: emptyEngagement,
    });

    await request(app.getHttpServer())
      .get('/api/admin/statistics?period=week')
      .expect(200)
      .expect((response) => {
        expect(response.body.period).toBe('week');
      });

    expect(adminAuthService.getStatistics).toHaveBeenCalledWith('week');
  });

  it('requires an admin session for the statistics API', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValueOnce(null);
    await request(app.getHttpServer()).get('/api/admin/statistics').expect(401);
    expect(adminAuthService.getStatistics).not.toHaveBeenCalled();
  });

  it('serves account-level interactions for the selected period and page', async () => {
    await request(app.getHttpServer())
      .get(
        '/api/admin/statistics/interactions?period=week&type=rating&page=2&scope=database&targetId=42&includeDescendants=true',
      )
      .expect(200)
      .expect((response) => {
        expect(response.body.type).toBe('rating');
        expect(response.body.rows[0]).toMatchObject({
          accountName: 'Nguyễn An',
          targetName: 'Khu du lịch mẫu',
          rating: 5,
        });
      });

    expect(adminAuthService.getStatisticsInteractions).toHaveBeenCalledWith(
      'week',
      'rating',
      2,
      {
        scope: 'database',
        targetId: '42',
        includeDescendants: 'true',
      },
    );
  });

  it('requires an admin session to view account-level interactions', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValueOnce(null);
    await request(app.getHttpServer())
      .get('/api/admin/statistics/interactions?type=comment')
      .expect(401);
    expect(adminAuthService.getStatisticsInteractions).not.toHaveBeenCalled();
  });

  it('shows but disables feature navigation until an admin signs in', async () => {
    await request(app.getHttpServer())
      .get('/admin/login')
      .expect(200)
      .expect(/data-site-navigation/)
      .expect((response) => {
        expect(response.text).toContain('class="main-nav"');
        expect(response.text).toContain('/css/quan-tri-dang-nhap.css');
        expect(response.text).toContain(
          '<body class="login-page admin-login-page">',
        );
        expect(response.text).not.toContain('class="admin-login-story"');
        expect(response.text).toContain('id="destinationPanoramaBackground"');
        expect(response.text).toContain(
          '<script type="module" src="/js/kham-pha-toan-canh.js"></script>',
        );
        expect(response.text).toContain('class="login-card admin-login-card"');
        expect(response.text).toContain(
          'class="page-back-arrow" href="/" aria-label="Về trang du lịch công khai"',
        );
        expect(response.text).toContain('id="login-form"');
        expect(response.text).toContain(
          'href="/khu-vuc/dang-nhap">Đăng nhập cổng quản lý khu vực</a>',
        );
        expect(response.text).toContain('id="adminPasswordVisibility"');
        expect(response.text).toContain('aria-label="Hiển thị mật khẩu"');
        expect(response.text).toContain(
          "passwordInput.type = showPassword ? 'text' : 'password'",
        );
        expect(response.text).not.toContain('class="header-map"');
        const nav = response.text.match(
          /<nav class="main-nav"[\s\S]*?<\/nav>/u,
        )?.[0];
        const links = [...(nav ?? '').matchAll(/<a\b([^>]*)>/gu)];
        expect(links.length).toBeGreaterThan(0);
        expect(
          links.every(
            ([, attributes]) =>
              attributes.includes('aria-disabled="true"') &&
              attributes.includes('tabindex="-1"'),
          ),
        ).toBe(true);
        expect(response.text.indexOf('</nav>')).toBeLessThan(
          response.text.indexOf(
            '<div class="header-actions template-actions">',
          ),
        );
        expect(response.text).toContain('id="mobileMenuToggle"');
      })
      .expect(/Đăng nhập quản trị/);
  });
});
