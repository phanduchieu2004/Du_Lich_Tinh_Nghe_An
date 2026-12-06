import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { UserAuthService } from '../user-auth/user-auth.service.js';
import { AdminAuthService } from '../admin/admin-auth.service.js';
import { BanDoController } from './ban-do.controller.js';
import { UserOrAdminSessionGuard } from '../user-auth/user-or-admin-session.guard.js';
import { BanDoService } from './ban-do.service.js';
import { MapCatalogService } from './map-catalog.service.js';
import { MapRoutingService } from './map-routing.service.js';

describe('BanDoController user access', () => {
  let app: INestApplication;
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue(null),
  };
  const mapRoutingService = {
    getRoute: vi.fn().mockResolvedValue({ coordinates: [] }),
  };
  const mapCatalogService = {
    getCatalog: vi.fn().mockResolvedValue({ places: [] }),
    getDestinationImages: vi.fn().mockResolvedValue([]),
    locatePlace: vi.fn(),
  };
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue(null),
  };

  beforeEach(async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    const moduleRef = await Test.createTestingModule({
      controllers: [BanDoController],
      providers: [
        UserOrAdminSessionGuard,
        { provide: UserAuthService, useValue: userAuthService },
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: BanDoService, useValue: {} },
        { provide: MapCatalogService, useValue: mapCatalogService },
        { provide: MapRoutingService, useValue: mapRoutingService },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('allows anonymous visitors to read public map data', async () => {
    await request(app.getHttpServer())
      .get('/api/map/places')
      .expect(200)
      .expect([]);
    await request(app.getHttpServer())
      .get('/api/map/catalog')
      .expect(200)
      .expect({ places: [] });
    expect(mapCatalogService.getCatalog).toHaveBeenCalledTimes(2);
  });

  it('allows anonymous visitors to read canonical destination image URLs', async () => {
    await request(app.getHttpServer())
      .get('/api/map/destination-images')
      .expect(200)
      .expect([]);
    expect(mapCatalogService.getDestinationImages).toHaveBeenCalledOnce();
  });

  it('keeps external geocoding and route calculation behind authentication', async () => {
    await request(app.getHttpServer()).get('/api/map/geocode?id=1').expect(401);
    await request(app.getHttpServer())
      .post('/api/map/route')
      .send({ points: [], profile: 'driving' })
      .expect(401);
    expect(mapRoutingService.getRoute).not.toHaveBeenCalled();
  });

  it('allows an admin to read catalog data for the place detail page', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/map/catalog')
      .expect(200)
      .expect({ places: [] });
    expect(mapCatalogService.getCatalog).toHaveBeenCalledOnce();
  });

  it('allows an admin to use map route calculation', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .post('/api/map/route')
      .send({ points: [], profile: 'driving' })
      .expect(201)
      .expect({ coordinates: [] });
    expect(mapRoutingService.getRoute).toHaveBeenCalledOnce();
  });
});
