import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  AdminAuthController,
  AdminManagementController,
  AdminPageController,
  AdminSessionGuard,
} from './admin.controller.js';
import { AdminAuthService } from './admin-auth.service.js';
import { AdminPlaceEditorService } from './admin-place-editor.service.js';
import { UserAuthService } from '../user-auth/user-auth.service.js';
import { configureViews } from '../configure-views.js';
import { TestService } from '../test/test.service.js';

describe('AdminAuthController role switching', () => {
  let app: INestApplication;
  const adminAuthService = {
    login: vi.fn().mockResolvedValue({
      token: 'admin-session-token',
      email: 'admin@example.com',
    }),
    getAdminForRequest: vi.fn().mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    }),
    getStatistics: vi.fn().mockResolvedValue({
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
    }),
  };

  beforeEach(async () => {
    adminAuthService.login.mockResolvedValue({
      token: 'admin-session-token',
      email: 'admin@example.com',
    });
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    adminAuthService.getStatistics.mockResolvedValue({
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
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AdminAuthController,
        AdminManagementController,
        AdminPageController,
      ],
      providers: [
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: AdminPlaceEditorService, useValue: {} },
        { provide: TestService, useValue: {} },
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
      .expect(/data-tab="database"/)
      .expect(/data-tab="tourism"/)
      .expect(/Dữ liệu du lịch/)
      .expect(/Quản lý khu du lịch/)
      .expect(/data-tourism-category="destinations"/)
      .expect(/data-tourism-category="festivals"/)
      .expect(/id="tourism-rows"/)
      .expect(/src="\/js\/admin-tourism.js"/)
      .expect(/data-database-locale="vi"/)
      .expect(/data-database-locale="en"/)
      .expect(/data-database-locale="lo"/)
      .expect(/id="database-table-list"/)
      .expect(/id="database-record-dialog"/)
      .expect(/src="\/js\/admin-database.js"/)
      .expect(/data-dashboard-stat="areasTotal"/)
      .expect(/data-dashboard-stat="destinationsTotal"/)
      .expect(/data-dashboard-stat="festivalsTotal"/)
      .expect(/data-dashboard-stat="usersTotal"/)
      .expect(/data-dashboard-status="festivals"/)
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
        expect(navigation).toContain('/kham-pha?section=services');
        expect(navigation).toContain('/kham-pha?section=media');
        expect(navigation).toContain('/vr360');
        expect(navigation).not.toContain('href="/media"');
        expect(navigation).not.toContain('href="/cam-nang/quan-ly"');
      })
      .expect(/id="user-form"/)
      .expect(/data-tab="users"/)
      .expect(/id="database"/)
      .expect((response) => {
        expect(response.text).not.toContain('data-tab="regions"');
        expect(response.text).not.toContain('id="region-form"');
      })
      .expect(/id="adminLogoutButton"/);
  });

  it('renders the protected statistics page and navigation link', async () => {
    await request(app.getHttpServer())
      .get('/admin/statistics')
      .expect(200)
      .expect(/Thống kê hệ thống/)
      .expect(/href="\/admin\/statistics" aria-current="page"/)
      .expect(/id="locationPieChart"/)
      .expect(/id="mediaBarChart"/)
      .expect(/id="userLineChart"/);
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
      });
    expect(adminAuthService.getStatistics).toHaveBeenCalledTimes(1);
  });

  it('requires an admin session for the statistics API', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValueOnce(null);
    await request(app.getHttpServer()).get('/api/admin/statistics').expect(401);
    expect(adminAuthService.getStatistics).not.toHaveBeenCalled();
  });

  it('shows but disables feature navigation until an admin signs in', async () => {
    await request(app.getHttpServer())
      .get('/admin/login')
      .expect(200)
      .expect(/data-site-navigation/)
      .expect((response) => {
        expect(response.text).toContain('class="main-nav"');
        expect(response.text).toContain('/css/admin-login.css');
        expect(response.text).toContain(
          '<body class="login-page admin-login-page">',
        );
        expect(response.text).not.toContain('class="admin-login-story"');
        expect(response.text).toContain(
          'id="destinationPanoramaBackground"',
        );
        expect(response.text).toContain(
          '<script type="module" src="/js/kham-pha-panorama.js"></script>',
        );
        expect(response.text).toContain(
          'class="login-card admin-login-card"',
        );
        expect(response.text).toContain('id="login-form"');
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
