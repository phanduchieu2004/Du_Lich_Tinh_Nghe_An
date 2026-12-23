import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  UserAuthController,
  UserPortalController,
  UserSessionGuard,
} from './nguoi-dung-xac-thuc-bo-dieu-khien.js';
import { UserAuthService } from './nguoi-dung-xac-thuc-dich-vu.js';
import { configureViews } from '../cau-hinh-giao-dien.js';

describe('User authentication portals', () => {
  let app: INestApplication;
  const userAuthService = {
    register: vi.fn().mockResolvedValue({
      token: 'registered-session-token',
      user: { id: '18', email: 'new@example.com', fullName: 'New User' },
    }),
    login: vi.fn().mockResolvedValue({
      token: 'user-session-token',
      user: { id: '18', email: 'user@example.com', fullName: 'User' },
    }),
    getUserForRequest: vi.fn().mockResolvedValue(null),
    updateOwnProfile: vi.fn().mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
      phone: null,
      nationalityCode: 'VN',
      avatarUrl: null,
    }),
    logout: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    userAuthService.login.mockResolvedValue({
      token: 'user-session-token',
      user: { id: '18', email: 'user@example.com', fullName: 'User' },
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [UserAuthController, UserPortalController],
      providers: [
        { provide: UserAuthService, useValue: userAuthService },
        UserSessionGuard,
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

  it('creates a user session without granting an admin session', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/user/register')
      .send({
        fullName: 'New User',
        email: 'new@example.com',
        password: 'strong-password',
        nationalityCode: 'VN',
      })
      .expect(201, { ok: true });

    expect(userAuthService.register).toHaveBeenCalledWith(
      'New User',
      'new@example.com',
      'strong-password',
      'VN',
    );
    const cookies = response.headers['set-cookie'] as string[];
    const userCookie = cookies.find((cookie) =>
      cookie.startsWith('user_session='),
    );
    const clearedAdminCookie = cookies.find((cookie) =>
      cookie.startsWith('admin_session='),
    );
    expect(userCookie).toContain('user_session=');
    expect(userCookie).toContain('HttpOnly');
    expect(clearedAdminCookie).toContain('admin_session=;');
    expect(clearedAdminCookie).toContain('Expires=');
  });

  it('redirects signed-out visitors from the account page to sign-in', async () => {
    await request(app.getHttpServer())
      .get('/tai-khoan')
      .expect(302)
      .expect('Location', '/dang-nhap');
  });

  it('renders the shared navigation on user sign-in and registration pages', async () => {
    for (const path of ['/dang-nhap', '/dang-ky']) {
      await request(app.getHttpServer())
        .get(path)
        .expect(200)
        .expect(/data-site-navigation/)
        .expect(/class="header-map"/)
        .expect(/id="mobileMenuToggle"/);
    }
  });

  it('sends newly registered users to the home page', async () => {
    await request(app.getHttpServer())
      .get('/dang-ky')
      .expect(200)
      .expect(/data-redirect="\/"/)
      .expect(/data-nationality-picker/)
      .expect(/name="nationalityCode"/)
      .expect(/id="nationality-options-data"/)
      .expect(/src="\/js\/bo-chon-quoc-tich.js"/);
  });

  it('uses the centered layout on the user sign-in page', async () => {
    await request(app.getHttpServer())
      .get('/dang-nhap')
      .expect(200)
      .expect(/class="login-page user-portal-page"/)
      .expect(/href="\/css\/nguoi-dung-dang-nhap.css"/);
  });

  it('returns to a safe requested page after sign-in', async () => {
    await request(app.getHttpServer())
      .get('/dang-nhap')
      .expect(200)
      .expect(/data-redirect="\/"/);

    await request(app.getHttpServer())
      .get('/dang-nhap')
      .query({ returnTo: '/kham-pha?section=destinations' })
      .expect(200)
      .expect(/data-redirect="\/kham-pha\?section=destinations"/);

    await request(app.getHttpServer())
      .get('/dang-nhap')
      .query({ returnTo: '//example.com' })
      .expect(200)
      .expect(/data-redirect="\/"/);
  });

  it('renders the profile editor for an authenticated user', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
      phone: null,
      nationalityCode: 'VN',
      avatarUrl: null,
    });

    await request(app.getHttpServer())
      .get('/tai-khoan')
      .expect(200)
      .expect(/data-account-profile/)
      .expect(/data-profile-endpoint="\/api\/user\/profile"/)
      .expect(/name="nationalityCode"/);
  });

  it('requires an authenticated user for the profile API', async () => {
    await request(app.getHttpServer())
      .get('/api/user/profile')
      .expect(401);
  });

  it('requires the user request header before updating a profile', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
      phone: null,
      nationalityCode: 'VN',
      avatarUrl: null,
    });

    await request(app.getHttpServer())
      .patch('/api/user/profile')
      .send({
        fullName: 'Updated User',
        email: 'user@example.com',
        phone: '',
        nationalityCode: 'VN',
      })
      .expect(403);
    expect(userAuthService.updateOwnProfile).not.toHaveBeenCalled();
  });

  it('updates the authenticated user profile with the required request header', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
      phone: null,
      nationalityCode: 'VN',
      avatarUrl: null,
    });

    await request(app.getHttpServer())
      .patch('/api/user/profile')
      .set('X-User-Request', '1')
      .field('fullName', 'Updated User')
      .field('email', 'updated@example.com')
      .field('phone', '555-0100')
      .field('nationalityCode', 'VN')
      .expect(200, {
        id: '18',
        email: 'user@example.com',
        fullName: 'User',
        phone: null,
        nationalityCode: 'VN',
        avatarUrl: null,
      });

    expect(userAuthService.updateOwnProfile).toHaveBeenCalledWith(
      '18',
      expect.objectContaining({
        fullName: 'Updated User',
        email: 'updated@example.com',
        phone: '555-0100',
        nationalityCode: 'VN',
      }),
      undefined,
    );
  });

  it('creates a persistent user session when remember me is selected', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/user/login')
      .send({
        email: 'user@example.com',
        password: 'strong-password',
        rememberMe: true,
      })
      .expect(201, { ok: true });

    expect(userAuthService.login).toHaveBeenCalledWith(
      'user@example.com',
      'strong-password',
      true,
    );
    const cookies = response.headers['set-cookie'] as string[];
    expect(
      cookies.find((cookie) => cookie.startsWith('user_session=')),
    ).toContain('Max-Age=2592000');
  });

  it('rejects invalid remember-me values', async () => {
    await request(app.getHttpServer())
      .post('/api/user/login')
      .send({
        email: 'user@example.com',
        password: 'strong-password',
        rememberMe: 'yes',
      })
      .expect(400);

    expect(userAuthService.login).not.toHaveBeenCalled();
  });
});
