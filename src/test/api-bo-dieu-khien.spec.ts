import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ApiController, ApiDevelopmentGuard } from './api-bo-dieu-khien.js';
import { TestService } from './kiem-thu-dich-vu.js';
import { AdminSessionGuard } from '../admin/quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';

describe('ApiController', () => {
  let app: INestApplication;
  const testService = {
    getTables: vi
      .fn()
      .mockResolvedValue({ schema: 'public', tables: ['places'] }),
    createRow: vi.fn().mockResolvedValue({ id: 1 }),
    getLibrary: vi.fn().mockResolvedValue({
      entries: [],
      categories: [],
      total: 0,
      page: 1,
      pageSize: 12,
    }),
  };
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    }),
  };

  beforeEach(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [ApiController],
      providers: [
        ApiDevelopmentGuard,
        AdminSessionGuard,
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: TestService, useValue: testService },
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

  it('serves the database API on the /api prefix', async () => {
    await request(app.getHttpServer())
      .get('/api/tables')
      .expect(200)
      .expect({ schema: 'public', tables: ['places'] });
  });

  it('serves searchable, paginated digital library records', async () => {
    const result = {
      entries: [],
      categories: [],
      total: 0,
      page: 2,
      pageSize: 12,
    };
    testService.getLibrary.mockResolvedValueOnce(result);

    await request(app.getHttpServer())
      .get('/api/library?q=Lang&type=di-tich&page=2')
      .expect(200)
      .expect(result);

    expect(testService.getLibrary).toHaveBeenCalledWith('Lang', 'di-tich', 2);
  });

  it('rejects invalid digital library page numbers', async () => {
    await request(app.getHttpServer())
      .get('/api/library?page=0')
      .expect(400);
  });

  it('hides the generic database API in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await request(app.getHttpServer()).get('/api/tables').expect(404);
  });

  it('rejects database writes from unauthenticated visitors in development', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer())
      .post('/api/tables/places')
      .set('Cookie', 'user_session=normal-user-session')
      .send({ name: 'Test' })
      .expect(401);
    expect(testService.createRow).not.toHaveBeenCalled();
  });

  it('requires an admin session even to read test database tables', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get('/api/tables')
      .set('Cookie', 'user_session=normal-user-session')
      .expect(401);
    expect(testService.getTables).not.toHaveBeenCalled();
  });

  it('allows database writes only for an admin with the admin request header', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValueOnce({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .post('/api/tables/places')
      .set('x-admin-request', '1')
      .send({ name: 'Test' })
      .expect(201)
      .expect({ id: 1 });
    expect(testService.createRow).toHaveBeenCalledWith('places', {
      name: 'Test',
    });
  });

});
