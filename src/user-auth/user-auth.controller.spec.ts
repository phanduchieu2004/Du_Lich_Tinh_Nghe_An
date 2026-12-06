import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  UserAuthController,
  UserPortalController,
} from './user-auth.controller.js';
import { UserAuthService } from './user-auth.service.js';
import { configureViews } from '../configure-views.js';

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
    logout: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    userAuthService.login.mockResolvedValue({
      token: 'user-session-token',
      user: { id: '18', email: 'user@example.com', fullName: 'User' },
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [UserAuthController, UserPortalController],
      providers: [{ provide: UserAuthService, useValue: userAuthService }],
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
      })
      .expect(201, { ok: true });

    expect(userAuthService.register).toHaveBeenCalledWith(
      'New User',
      'new@example.com',
      'strong-password',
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

  it('redirects the retired account page to the home page', async () => {
    await request(app.getHttpServer())
      .get('/tai-khoan')
      .expect(302)
      .expect('Location', '/');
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
      .expect(/data-redirect="\/"/);
  });

  it('uses the centered layout on the user sign-in page', async () => {
    await request(app.getHttpServer())
      .get('/dang-nhap')
      .expect(200)
      .expect(/class="login-page user-portal-page"/)
      .expect(/href="\/css\/user-login.css"/);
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

  it('redirects authenticated users away from the retired account page', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });

    await request(app.getHttpServer())
      .get('/tai-khoan')
      .expect(302)
      .expect('Location', '/');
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
