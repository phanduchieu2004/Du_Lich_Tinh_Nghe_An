import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { TestController } from './kiem-thu-bo-dieu-khien.js';

describe('TestController', () => {
  let app: INestApplication;
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue(null),
  };

  beforeEach(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    const moduleRef = await Test.createTestingModule({
      controllers: [TestController],
      providers: [{ provide: AdminAuthService, useValue: adminAuthService }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('redirects unauthenticated visitors away from data-management pages', async () => {
    await request(app.getHttpServer())
      .get('/test')
      .expect(302)
      .expect('location', '/admin/login');
    await request(app.getHttpServer())
      .get('/test/library')
      .expect(302)
      .expect('location', '/admin/login');
    await request(app.getHttpServer())
      .get('/test')
      .set('Cookie', 'user_session=normal-user-session')
      .expect(302)
      .expect('location', '/admin/login');
  });
});
