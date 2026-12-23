import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  AdminManagementController,
  AdminPageController,
  AdminSessionGuard,
} from './quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from './quan-tri-xac-thuc-dich-vu.js';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { TestService } from '../test/kiem-thu-dich-vu.js';

describe('Admin database page', () => {
  let app: INestApplication;
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue(null),
    listDatabaseTables: vi.fn().mockResolvedValue({
      schema: 'public',
      tables: ['hien_vat', 'thuc_the_diem_den'],
    }),
    getDatabaseTableRows: vi.fn().mockResolvedValue({
      schema: 'public',
      table: 'hien_vat',
      columns: [{ columnName: 'id', dataType: 'integer', isNullable: false }],
      rows: [{ id: 8 }],
      total: 1,
      page: 1,
      pageSize: 25,
    }),
  };
  const placeEditorService = {};
  const databaseEditorService = {
    getTables: vi.fn().mockResolvedValue({
      schema: 'public',
      tables: ['danh_nhan'],
    }),
    getRows: vi.fn().mockResolvedValue({
      schema: 'public',
      table: 'danh_nhan',
      columns: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
      primaryKey: ['id'],
      rows: [{ id: 8 }],
      total: 1,
      page: 1,
      pageSize: 50,
    }),
    getRow: vi.fn().mockResolvedValue({
      columns: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
      columnsByLanguage: {
        vi: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        en: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        lo: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
      },
      primaryKey: ['id'],
      row: { id: 8 },
    }),
    getAdminTourismRows: vi.fn().mockResolvedValue({
      category: 'destinations',
      rows: [{ id: 8, ten_tieng_viet: 'Điểm đến' }],
      total: 1,
      page: 1,
      pageSize: 50,
    }),
    updateAdminDestinationBestTime: vi.fn().mockResolvedValue({
      id: 8,
      thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
      mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
    }),
    deleteAdminDestinationBestTime: vi.fn().mockResolvedValue({ deleted: true }),
    createRow: vi.fn().mockResolvedValue({ id: 9 }),
    updateRow: vi.fn().mockResolvedValue({ id: 8 }),
    deleteRow: vi.fn().mockResolvedValue({ deleted: true }),
  };

  beforeEach(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    adminAuthService.listDatabaseTables.mockResolvedValue({
      schema: 'public',
      tables: ['hien_vat', 'thuc_the_diem_den'],
    });
    adminAuthService.getDatabaseTableRows.mockResolvedValue({
      schema: 'public',
      table: 'hien_vat',
      columns: [{ columnName: 'id', dataType: 'integer', isNullable: false }],
      rows: [{ id: 8 }],
      total: 1,
      page: 1,
      pageSize: 25,
    });
    databaseEditorService.getTables.mockResolvedValue({
      schema: 'public',
      tables: ['danh_nhan'],
    });
    databaseEditorService.getRows.mockResolvedValue({
      schema: 'public',
      table: 'danh_nhan',
      columns: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
      primaryKey: ['id'],
      rows: [{ id: 8 }],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    databaseEditorService.getRow.mockResolvedValue({
      columns: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
      columnsByLanguage: {
        vi: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        en: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        lo: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
      },
      primaryKey: ['id'],
      row: { id: 8 },
    });
    databaseEditorService.getAdminTourismRows.mockResolvedValue({
      category: 'destinations',
      rows: [{ id: 8, ten_tieng_viet: 'Điểm đến' }],
      total: 1,
      page: 1,
      pageSize: 50,
    });
    databaseEditorService.updateAdminDestinationBestTime.mockResolvedValue({
      id: 8,
      thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
      mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
    });
    databaseEditorService.deleteAdminDestinationBestTime.mockResolvedValue({
      deleted: true,
    });
    databaseEditorService.createRow.mockResolvedValue({ id: 9 });
    databaseEditorService.updateRow.mockResolvedValue({ id: 8 });
    databaseEditorService.deleteRow.mockResolvedValue({ deleted: true });

    const moduleRef = await Test.createTestingModule({
      controllers: [AdminPageController, AdminManagementController],
      providers: [
        AdminSessionGuard,
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: AdminPlaceEditorService, useValue: placeEditorService },
        { provide: TestService, useValue: databaseEditorService },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('requires an admin session to open the database page', async () => {
    await request(app.getHttpServer())
      .get('/admin/database')
      .expect(302)
      .expect('location', '/admin/login');
  });

  it('serves the complete database test page for an admin', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/admin/database')
      .expect(200)
      .expect(/Quản lý cơ sở dữ liệu \| Du lịch Nghệ An/)
      .expect(/id="tableList"/)
      .expect(/Nhập Excel/)
      .expect(/Thêm bản ghi/);
  });

  it('does not expose the development database page in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await request(app.getHttpServer())
      .get('/admin/database')
      .expect(404);
  });

  it('serves the current table names through the admin-only API', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/admin/database/tables')
      .expect(200)
      .expect({
        schema: 'public',
        tables: ['hien_vat', 'thuc_the_diem_den'],
      });
    expect(adminAuthService.listDatabaseTables).toHaveBeenCalledOnce();
  });

  it('rejects unauthenticated requests to the table-list API', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/database/tables')
      .expect(401);
    expect(adminAuthService.listDatabaseTables).not.toHaveBeenCalled();
  });

  it('returns the selected table columns and paged rows', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/admin/database/tables/hien_vat?page=1')
      .expect(200)
      .expect({
        schema: 'public',
        table: 'hien_vat',
        columns: [{ columnName: 'id', dataType: 'integer', isNullable: false }],
        rows: [{ id: 8 }],
        total: 1,
        page: 1,
        pageSize: 25,
      });
    expect(adminAuthService.getDatabaseTableRows).toHaveBeenCalledWith(
      'hien_vat',
      1,
    );
  });

  it('rejects invalid table page numbers', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/admin/database/tables/hien_vat?page=0')
      .expect(400);
    expect(adminAuthService.getDatabaseTableRows).not.toHaveBeenCalled();
  });

  it('exposes safe table CRUD through the protected admin API', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables')
      .expect(200, { schema: 'public', tables: ['danh_nhan'] });
    await request(app.getHttpServer())
      .get(
        '/api/admin/database-editor/tables/danh_nhan/record?key=%7B%22id%22%3A8%7D',
      )
      .expect(200, {
        columns: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        columnsByLanguage: {
          vi: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
          en: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
          lo: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        },
        primaryKey: ['id'],
        row: { id: 8 },
      });
    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables/danh_nhan/record?key=invalid')
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables/danh_nhan?q=demo&page=1&language=vi')
      .expect(200, {
        schema: 'public',
        table: 'danh_nhan',
        columns: [{ columnName: 'id', dataType: 'integer', isNullable: 'NO' }],
        primaryKey: ['id'],
        rows: [{ id: 8 }],
        total: 1,
        page: 1,
        pageSize: 50,
      });
    await request(app.getHttpServer())
      .get('/api/admin/tourism/destinations?q=diem&page=2')
      .expect(200, {
        category: 'destinations',
        rows: [{ id: 8, ten_tieng_viet: 'Điểm đến' }],
        total: 1,
        page: 1,
        pageSize: 50,
      });
    await request(app.getHttpServer())
      .patch('/api/admin/tourism/best-times/8')
      .set('x-admin-request', '1')
      .send({
        bestTime: 'Tháng 3–5',
        description: 'Cảnh sắc xanh tươi.',
        photoSpots: 'Bờ hồ',
        seasonalActivities: 'Ngắm hoa',
        weatherNotes: 'Chuẩn bị áo mưa.',
      })
      .expect(200, {
        id: 8,
        thoi_diem_tham_quan_dep_nhat: 'Tháng 3–5',
        mo_ta_thoi_diem_tham_quan: 'Cảnh sắc xanh tươi.',
      });
    await request(app.getHttpServer())
      .delete('/api/admin/tourism/best-times/8')
      .set('x-admin-request', '1')
      .expect(200, { deleted: true });
    await request(app.getHttpServer())
      .post('/api/admin/database-editor/tables/danh_nhan')
      .set('x-admin-request', '1')
      .send({ values: { ten: 'Tên mới' } })
      .expect(201, { id: 9 });
    await request(app.getHttpServer())
      .patch('/api/admin/database-editor/tables/danh_nhan')
      .set('x-admin-request', '1')
      .send({ key: { id: 8 }, values: { ten: 'Đã sửa' } })
      .expect(200, { id: 8 });
    await request(app.getHttpServer())
      .delete('/api/admin/database-editor/tables/danh_nhan')
      .set('x-admin-request', '1')
      .send({ key: { id: 8 } })
      .expect(200, { deleted: true });

    expect(databaseEditorService.getTables).toHaveBeenCalledWith(true, true);
    expect(databaseEditorService.getRow).toHaveBeenCalledWith(
      'danh_nhan',
      { key: { id: 8 } },
      true,
      true,
    );
    expect(databaseEditorService.getRows).toHaveBeenCalledWith(
      'danh_nhan',
      'demo',
      1,
      true,
      true,
      'vi',
    );
    expect(databaseEditorService.getAdminTourismRows).toHaveBeenCalledWith(
      'destinations',
      'diem',
      2,
    );
    expect(
      databaseEditorService.updateAdminDestinationBestTime,
    ).toHaveBeenCalledWith(8, {
      bestTime: 'Tháng 3–5',
      description: 'Cảnh sắc xanh tươi.',
      photoSpots: 'Bờ hồ',
      seasonalActivities: 'Ngắm hoa',
      weatherNotes: 'Chuẩn bị áo mưa.',
    });
    expect(
      databaseEditorService.deleteAdminDestinationBestTime,
    ).toHaveBeenCalledWith(8);
    expect(databaseEditorService.createRow).toHaveBeenCalledWith(
      'danh_nhan',
      { values: { ten: 'Tên mới' } },
      true,
      true,
    );
    expect(databaseEditorService.updateRow).toHaveBeenCalledWith(
      'danh_nhan',
      { key: { id: 8 }, values: { ten: 'Đã sửa' } },
      true,
      true,
    );
    expect(databaseEditorService.deleteRow).toHaveBeenCalledWith(
      'danh_nhan',
      { key: { id: 8 } },
      true,
      true,
    );
  });

  it('loads a complete localized record for the update form', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get(
        '/api/admin/database-editor/tables/danh_nhan/record?key=%7B%22id%22%3A8%7D',
      )
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables/danh_nhan/record?key=invalid')
      .expect(400);

    expect(databaseEditorService.getRow).toHaveBeenCalledTimes(1);
    expect(databaseEditorService.getRow).toHaveBeenCalledWith(
      'danh_nhan',
      { key: { id: 8 } },
      true,
      true,
    );
  });

  it('requires an admin session for generic table mutations', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/database-editor/tables/danh_nhan')
      .set('x-admin-request', '1')
      .send({ values: { ten: 'No' } })
      .expect(401);
    expect(databaseEditorService.createRow).not.toHaveBeenCalled();
  });

  it('rejects unsafe page values and oversized database searches', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables/danh_nhan?page=9007199254740991')
      .expect(400);
    await request(app.getHttpServer())
      .get(`/api/admin/database-editor/tables/danh_nhan?q=${'a'.repeat(201)}`)
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables/danh_nhan?language=fr')
      .expect(400);
    expect(databaseEditorService.getRows).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .get('/api/admin/database-editor/tables/danh_nhan?language=lo')
      .expect(200);
    expect(databaseEditorService.getRows).toHaveBeenCalledWith(
      'danh_nhan',
      '',
      1,
      true,
      true,
      'lo',
    );
    await request(app.getHttpServer())
      .get('/api/admin/tourism/unknown')
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/admin/tourism/festivals?page=9007199254740991')
      .expect(400);
    expect(databaseEditorService.getAdminTourismRows).not.toHaveBeenCalled();
  });
});
