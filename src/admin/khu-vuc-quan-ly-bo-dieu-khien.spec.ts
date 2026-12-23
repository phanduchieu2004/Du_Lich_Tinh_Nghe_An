import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  AdminAreaManagerContentProposalController,
  AdminAreaManagerContentProposalPageController,
  AdminAreaManagerController,
  AreaManagerAuthController,
  AreaManagerManagementController,
  AreaManagerPageController,
  AreaManagerSessionGuard,
} from './khu-vuc-quan-ly-bo-dieu-khien.js';
import { AdminAuthService } from './quan-tri-xac-thuc-dich-vu.js';
import { AreaManagerService } from './khu-vuc-quan-ly-dich-vu.js';
import { AreaManagerContentProposalService } from './khu-vuc-quan-ly-noi-dung-de-xuat-dich-vu.js';
import { AdminSessionGuard } from './quan-tri-bo-dieu-khien.js';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { configureViews } from '../cau-hinh-giao-dien.js';

describe('Area manager portal', () => {
  let app: INestApplication;
  const adminAuthService = {
    getAdminForRequest: vi.fn(),
    getStatistics: vi.fn(),
    getStatisticsInteractions: vi.fn(),
  };
  const areaManagerService = {
    listManagers: vi.fn(),
    createManager: vi.fn(),
    updateManagerDisplayName: vi.fn(),
    deactivateManager: vi.fn(),
    listSubordinates: vi.fn(),
    createSubordinate: vi.fn(),
    deactivateSubordinate: vi.fn(),
    login: vi.fn(),
    getManagerForRequest: vi.fn(),
    requireManager: vi.fn(),
    logout: vi.fn(),
    listAreas: vi.fn(),
    listPlaces: vi.fn(),
    requireAreaAccess: vi.fn(),
    requirePlaceAccess: vi.fn(),
  };
  const placeEditorService = {
    createFigure: vi.fn().mockResolvedValue({ ok: true, code: 'DN-44-TEST' }),
    updateFigure: vi.fn().mockResolvedValue({ ok: true, code: 'DN-44-TEST' }),
    deleteFigure: vi.fn().mockResolvedValue({ ok: true, code: 'DN-44-TEST' }),
  };
  const contentProposalService = {
    getManagerEditor: vi.fn(),
    listForManager: vi.fn(),
    listHistoryForManager: vi.fn(),
    submit: vi.fn(),
    listForAdmin: vi.fn(),
    getForAdmin: vi.fn(),
    approveSelected: vi.fn(),
    approve: vi.fn(),
    restoreSelected: vi.fn(),
    reject: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      displayName: 'Administrator',
      avatarUrl: null,
    });
    areaManagerService.getManagerForRequest.mockResolvedValue({
      id: 8,
      email: 'manager@example.com',
      displayName: 'Nguyễn Văn A',
      regionId: 3,
      regionName: 'Khu vực mẫu',
      regionCode: 'AREA-03',
      isActive: true,
      position: 'region_manager',
      parentManagerId: null,
      permissions: [
        'areas',
        'places',
        'content',
        'artifacts',
        'amenities',
        'figures',
        'media',
      ],
    });
    areaManagerService.requireManager.mockResolvedValue({
      id: 8,
      email: 'manager@example.com',
      displayName: 'Nguyễn Văn A',
      regionId: 3,
      regionName: 'Khu vực mẫu',
      regionCode: 'AREA-03',
      isActive: true,
      position: 'region_manager',
      parentManagerId: null,
      permissions: [
        'areas',
        'places',
        'content',
        'artifacts',
        'amenities',
        'figures',
        'media',
      ],
    });
    areaManagerService.requirePlaceAccess.mockResolvedValue({
      permissions: [
        'areas',
        'places',
        'content',
        'artifacts',
        'amenities',
        'figures',
        'media',
      ],
    });
    placeEditorService.createFigure.mockResolvedValue({
      ok: true,
      code: 'DN-44-TEST',
    });
    areaManagerService.login.mockResolvedValue({ token: 'manager-session' });
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AreaManagerPageController,
        AdminAreaManagerController,
        AreaManagerAuthController,
        AreaManagerManagementController,
        AdminAreaManagerContentProposalController,
        AdminAreaManagerContentProposalPageController,
      ],
      providers: [
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: AreaManagerService, useValue: areaManagerService },
        {
          provide: AreaManagerContentProposalService,
          useValue: contentProposalService,
        },
        { provide: AdminPlaceEditorService, useValue: placeEditorService },
        AdminSessionGuard,
        AreaManagerSessionGuard,
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureViews(app as NestExpressApplication);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('renders the manager login and protects the manager dashboard', async () => {
    await request(app.getHttpServer())
      .get('/khu-vuc/dang-nhap')
      .expect(200)
      .expect(/Cổng cán bộ khu vực/);

    areaManagerService.getManagerForRequest.mockResolvedValueOnce(null);
    await request(app.getHttpServer())
      .get('/khu-vuc')
      .expect(302)
      .expect('Location', '/khu-vuc/dang-nhap');

    await request(app.getHttpServer())
      .get('/khu-vuc')
      .expect(200)
      .expect(/Khu vực mẫu/)
      .expect(/quan-tri-bang-dieu-khien\.css/)
      .expect(/class="admin-hero"/)
      .expect(/id="manager-area-count"/)
      .expect(/id="manager-subarea-table"/)
      .expect(/id="manager-subarea-rows"/)
      .expect(/id="manager-subareas-tab"/)
      .expect(/id="manager-subareas-panel"/)
      .expect(/id="manager-destinations-tab"/)
      .expect(/id="manager-destinations-panel"/)
      .expect(/id="manager-place-rows"/)
      .expect((response) => {
        expect(response.text).not.toContain('manager-area-form');
        expect(response.text).not.toContain('manager-media-form');
        expect(response.text).not.toContain('manager-handbook-form');
        expect(response.text).not.toContain('Đề xuất của tôi');
      })
      .expect(/Điểm đến, khu vực con và nội dung/)
      .expect((response) => {
        expect(response.text).not.toContain('Thao tác / Khu vực cha');
      })
      .expect(/class="site-header atlas-navigation/)
      .expect(/data-account-role="area-manager"/)
      .expect(/id="areaManagerLogoutButton"/)
      .expect(/data-manager-nav-tab="areas"/)
      .expect(/data-manager-nav-tab="places"/)
      .expect(/class="admin-explore-menu"/)
      .expect(/Mùa tham quan/)
      .expect((response) => {
        expect(response.text).not.toContain('href="/admin/statistics"');
        expect(response.text).not.toContain('href="/admin/database"');
      })
      .expect(/data-manager-tab="areas"/)
      .expect(/data-manager-tab="places"/)
      .expect(/data-manager-tab="accounts"/)
      .expect(/src="\/js\/khu-vuc-quan-ly-dieu-huong.js"/);
  });

  it('renders area-scoped statistics inside the manager portal', async () => {
    areaManagerService.getManagerForRequest.mockResolvedValueOnce(null);
    await request(app.getHttpServer())
      .get('/khu-vuc/thong-ke')
      .expect(302)
      .expect('Location', '/khu-vuc/dang-nhap');

    await request(app.getHttpServer())
      .get('/khu-vuc/thong-ke')
      .expect(200)
      .expect(/Thống kê khu vực/)
      .expect(/data-statistics-api-base="\/api\/area-manager"/)
      .expect(/data-statistics-scope="area-manager"/)
      .expect(/href="\/khu-vuc\/thong-ke" aria-current="page"/)
      .expect(/Quản trị hệ thống/)
      .expect((response) => {
        expect(response.text).not.toContain('href="/admin/statistics"');
        expect(response.text).not.toContain('id="statisticsExport"');
      });
  });

  it('renders the central administrator account provisioning page', async () => {
    await request(app.getHttpServer())
      .get('/admin/area-managers')
      .expect(200)
      .expect(/Cán bộ quản lý khu vực/)
      .expect(/area-manager-account-form/)
      .expect(/name="displayName"/)
      .expect(/<th>Chức vụ<\/th>/)
      .expect(/area-manager-accounts-next/);
  });

  it('updates an area manager display name through the admin API', async () => {
    areaManagerService.updateManagerDisplayName.mockResolvedValue({
      id: 8,
      displayName: 'Nguyễn Văn A',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/area-managers/8/display-name')
      .set('X-Admin-Request', '1')
      .send({ displayName: 'Nguyễn Văn A' })
      .expect(200, { id: 8, displayName: 'Nguyễn Văn A' });
    expect(areaManagerService.updateManagerDisplayName).toHaveBeenCalledWith(
      8,
      'Nguyễn Văn A',
    );
  });

  it('creates an isolated HttpOnly manager session on login', async () => {
    await request(app.getHttpServer())
      .post('/api/area-manager/login')
      .send({ email: 'manager@example.com', password: 'strong-password' })
      .expect(201, { ok: true })
      .expect((response) => {
        const cookies = response.headers['set-cookie'] as string[];
        expect(
          cookies.some(
            (cookie) =>
              cookie.startsWith('area_manager_session=manager-session') &&
              cookie.includes('HttpOnly') &&
              cookie.includes('SameSite=Strict'),
          ),
        ).toBe(true);
      });
  });

  it('passes the selected area to the scoped works listing', async () => {
    areaManagerService.listPlaces.mockResolvedValue({
      rows: [],
      total: 0,
      page: 2,
      pageSize: 50,
    });
    await request(app.getHttpServer())
      .get('/api/area-manager/places?page=2&areaId=12&lang=lo')
      .expect(200, { rows: [], total: 0, page: 2, pageSize: 50 });

    expect(areaManagerService.listPlaces).toHaveBeenCalledWith(
      expect.any(Object),
      '',
      '2',
      '12',
      'lo',
    );
  });

  it('lets area managers submit scoped content proposals without writing directly', async () => {
    contentProposalService.getManagerEditor.mockResolvedValue({ groups: [] });
    contentProposalService.listForManager.mockResolvedValue([]);
    contentProposalService.listHistoryForManager.mockResolvedValue([]);
    contentProposalService.submit.mockResolvedValue({
      id: '17',
      status: 'pending',
    });

    await request(app.getHttpServer())
      .get('/api/area-manager/proposals')
      .expect(200, []);
    expect(contentProposalService.listHistoryForManager).toHaveBeenCalledWith(
      expect.any(Object),
      'vi',
    );

    await request(app.getHttpServer())
      .get('/api/area-manager/places/44/editor')
      .expect(200, { groups: [] });
    expect(contentProposalService.getManagerEditor).toHaveBeenCalledWith(
      expect.any(Object),
      44,
    );

    await request(app.getHttpServer())
      .post('/api/area-manager/places/44/proposals')
      .set('X-Area-Manager-Request', '1')
      .send({ updates: [] })
      .expect(201, { id: '17', status: 'pending' });
    expect(contentProposalService.submit).toHaveBeenCalledWith(
      expect.any(Object),
      44,
      { updates: [] },
    );
  });

  it('requires the figures permission before creating a figure for an area', async () => {
    areaManagerService.requirePlaceAccess.mockResolvedValueOnce({
      permissions: ['media'],
    });
    await request(app.getHttpServer())
      .post('/api/area-manager/places/44/figures')
      .set('X-Area-Manager-Request', '1')
      .send({ name: 'Danh nhân thử nghiệm' })
      .expect(403);
    expect(placeEditorService.createFigure).not.toHaveBeenCalled();

    areaManagerService.requirePlaceAccess.mockResolvedValueOnce({
      permissions: ['figures'],
    });
    await request(app.getHttpServer())
      .post('/api/area-manager/places/44/figures')
      .set('X-Area-Manager-Request', '1')
      .send({ name: 'Danh nhân thử nghiệm' })
      .expect(201, { ok: true, code: 'DN-44-TEST' });
    expect(placeEditorService.createFigure).toHaveBeenCalledWith(44, {
      name: 'Danh nhân thử nghiệm',
    });
  });

  it('exposes proposal review actions only through the authenticated admin API', async () => {
    contentProposalService.listForAdmin.mockResolvedValue([]);
    contentProposalService.getForAdmin.mockResolvedValue({
      id: '17',
      placeId: '44',
      payload: { updates: [], mediaAdditions: [], mediaRemovals: [] },
      status: 'pending',
    });
    contentProposalService.approveSelected.mockResolvedValue({
      ok: true,
      remainingCount: 0,
    });
    contentProposalService.approve.mockResolvedValue({ ok: true });
    contentProposalService.restoreSelected.mockResolvedValue({
      ok: true,
      remainingCount: 0,
    });
    contentProposalService.reject.mockResolvedValue({ ok: true });

    await request(app.getHttpServer())
      .get(
        '/api/admin/area-manager-content-proposals?status=pending&managerId=12',
      )
      .expect(200, []);
    expect(contentProposalService.listForAdmin).toHaveBeenCalledWith(
      'pending',
      '12',
    );

    await request(app.getHttpServer())
      .get('/api/admin/area-manager-content-proposals/17')
      .expect(200, {
        id: '17',
        placeId: '44',
        payload: { updates: [], mediaAdditions: [], mediaRemovals: [] },
        status: 'pending',
      });
    expect(contentProposalService.getForAdmin).toHaveBeenCalledWith('17');

    await request(app.getHttpServer())
      .post('/api/admin/area-manager-content-proposals/17/approve-selected')
      .set('X-Admin-Request', '1')
      .send({ selections: ['u:0:noi_dung'] })
      .expect(201, { ok: true, remainingCount: 0 });
    expect(contentProposalService.approveSelected).toHaveBeenCalledWith(
      '17',
      'admin@example.com',
      ['u:0:noi_dung'],
    );

    await request(app.getHttpServer())
      .post('/api/admin/area-manager-content-proposals/17/approve')
      .set('X-Admin-Request', '1')
      .expect(201, { ok: true });
    expect(contentProposalService.approve).toHaveBeenCalledWith(
      '17',
      'admin@example.com',
    );

    await request(app.getHttpServer())
      .post('/api/admin/area-manager-content-proposals/17/restore-selected')
      .set('X-Admin-Request', '1')
      .send({ selections: [0] })
      .expect(201, { ok: true, remainingCount: 0 });
    expect(contentProposalService.restoreSelected).toHaveBeenCalledWith(
      '17',
      [0],
    );

    await request(app.getHttpServer())
      .post('/api/admin/area-manager-content-proposals/17/reject')
      .set('X-Admin-Request', '1')
      .send({ note: 'Cần kiểm tra lại nội dung.' })
      .expect(201, { ok: true });
    expect(contentProposalService.reject).toHaveBeenCalledWith(
      '17',
      'admin@example.com',
      'Cần kiểm tra lại nội dung.',
    );
  });

  it('renders the separate admin review detail page with review controls at the bottom', async () => {
    await request(app.getHttpServer())
      .get('/admin/area-manager-content-proposals/17')
      .expect(200)
      .expect(/quan-tri-khu-vuc-quan-ly-de-xuat-chi-tiet\.css/)
      .expect(/id="reviewContentSections"/)
      .expect(/id="reviewFullSummary"/)
      .expect(/id="reviewApprove"/)
      .expect(/id="reviewReject"/)
      .expect(/data-proposal-id="17"/);
  });

  it('does not expose content approval or submission routes', async () => {
    await request(app.getHttpServer())
      .get('/admin/area-manager-content-requests')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/admin/area-manager-content-requests')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/area-manager/areas')
      .expect(404);
    await request(app.getHttpServer())
      .patch('/api/area-manager/areas/3')
      .expect(404);
    await request(app.getHttpServer())
      .delete('/api/area-manager/areas/3')
      .expect(404);
    await request(app.getHttpServer())
      .patch('/api/area-manager/places/44/editor')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/area-manager/places')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/area-manager/media')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/area-manager/media')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/area-manager/media/upload')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/area-manager/handbooks')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/area-manager/handbooks')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/area-manager/tourism/excel/template')
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/area-manager/tourism/excel/import')
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/area-manager/content-requests')
      .expect(404);
  });

  it('lets central administrators create manager accounts', async () => {
    areaManagerService.createManager.mockResolvedValue({
      id: 8,
      email: 'manager@example.com',
      regionId: 3,
      regionName: 'Khu vực mẫu',
      regionCode: 'AREA-03',
      isActive: true,
      position: 'region_manager',
      parentManagerId: null,
      permissions: [
        'areas',
        'places',
        'content',
        'artifacts',
        'amenities',
        'figures',
        'media',
      ],
    });
    await request(app.getHttpServer())
      .post('/api/admin/area-managers')
      .set('X-Admin-Request', '1')
      .send({
        email: 'manager@example.com',
        password: 'strong-password-123',
        regionId: 3,
      })
      .expect(201);
    expect(areaManagerService.createManager).toHaveBeenCalledWith({
      email: 'manager@example.com',
      password: 'strong-password-123',
      regionId: 3,
    });
  });

  it('exposes child account management routes to authenticated area managers', async () => {
    areaManagerService.listSubordinates.mockResolvedValue({
      rows: [],
      total: 0,
      page: 1,
      pageSize: 10,
    });

    await request(app.getHttpServer())
      .get('/api/area-manager/accounts?page=1')
      .expect(200, { rows: [], total: 0, page: 1, pageSize: 10 });

    areaManagerService.createSubordinate.mockResolvedValue({
      id: 12,
      email: 'specialist@example.com',
      regionId: 3,
      regionName: 'Khu vực mẫu',
      regionCode: 'AREA-03',
      position: 'specialist',
      parentManagerId: 8,
      permissions: ['media'],
      isActive: true,
    });
    await request(app.getHttpServer())
      .post('/api/area-manager/accounts')
      .set('X-Area-Manager-Request', '1')
      .send({
        email: 'specialist@example.com',
        password: 'strong-password-123',
        position: 'specialist',
        permissions: ['media'],
      })
      .expect(201);
    expect(areaManagerService.createSubordinate).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        position: 'specialist',
        permissions: ['media'],
      }),
    );
  });

  it('uses the signed-in manager region for statistics queries', async () => {
    adminAuthService.getStatistics.mockResolvedValue({
      period: 'week',
      summary: { locations: 4 },
    });
    await request(app.getHttpServer())
      .get('/api/area-manager/statistics?period=week&regionId=999')
      .expect(200, {
        period: 'week',
        summary: { locations: 4 },
      });
    expect(adminAuthService.getStatistics).toHaveBeenCalledWith('week', 3);

    adminAuthService.getStatisticsInteractions.mockResolvedValue({
      period: 'week',
      type: 'visit',
      rows: [],
    });
    await request(app.getHttpServer())
      .get(
        '/api/area-manager/statistics/interactions?period=week&type=visit&page=2&scope=database&targetId=3&includeDescendants=true',
      )
      .expect(200, {
        period: 'week',
        type: 'visit',
        rows: [],
      });
    expect(adminAuthService.getStatisticsInteractions).toHaveBeenCalledWith(
      'week',
      'visit',
      2,
      {
        scope: 'database',
        targetId: '3',
        includeDescendants: 'true',
      },
      3,
    );
  });
});
