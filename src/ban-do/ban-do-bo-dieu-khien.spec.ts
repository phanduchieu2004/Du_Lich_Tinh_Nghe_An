import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { BanDoController } from './ban-do-bo-dieu-khien.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';
import { BanDoService } from './ban-do-dich-vu.js';
import { MapCatalogService } from './ban-do-danh-muc-dich-vu.js';
import { MapRoutingService } from './ban-do-dinh-tuyen-dich-vu.js';

describe('BanDoController user access', () => {
  let app: INestApplication;
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue(null),
  };
  const mapRoutingService = {
    getRoute: vi.fn().mockResolvedValue({ coordinates: [] }),
    optimizeRoute: vi.fn().mockResolvedValue({ stopIndexes: [] }),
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

  it('passes the requested Lao locale to the map catalog', async () => {
    await request(app.getHttpServer())
      .get('/api/map/catalog?lang=lo')
      .expect(200)
      .expect({ places: [] });

    expect(mapCatalogService.getCatalog).toHaveBeenCalledWith('lo');
  });

  it('allows anonymous visitors to read canonical destination image URLs', async () => {
    await request(app.getHttpServer())
      .get('/api/map/destination-images')
      .expect(200)
      .expect([]);
    expect(mapCatalogService.getDestinationImages).toHaveBeenCalledOnce();
  });

  it('keeps external geocoding behind authentication', async () => {
    await request(app.getHttpServer()).get('/api/map/geocode?id=1').expect(401);
    expect(mapRoutingService.getRoute).not.toHaveBeenCalled();
  });

  it('allows anonymous visitors to calculate and optimize routes', async () => {
    await request(app.getHttpServer())
      .post('/api/map/route')
      .send({ points: [], profile: 'driving' })
      .expect(201);
    expect(mapRoutingService.getRoute).toHaveBeenCalledOnce();
    await request(app.getHttpServer())
      .post('/api/map/route')
      .send({ points: [], profile: 'driving', optimize: true })
      .expect(201);
    expect(mapRoutingService.optimizeRoute).toHaveBeenCalledOnce();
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

  it('uses the established route endpoint for itinerary optimization', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .post('/api/map/route')
      .send({ points: [], profile: 'driving', optimize: true })
      .expect(201)
      .expect({ stopIndexes: [] });
    expect(mapRoutingService.optimizeRoute).toHaveBeenCalledOnce();
    expect(mapRoutingService.getRoute).not.toHaveBeenCalled();
  });

  it('allows an admin to optimize a map itinerary', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .post('/api/map/route/optimize')
      .send({ points: [], profile: 'driving' })
      .expect(201)
      .expect({ stopIndexes: [] });
    expect(mapRoutingService.optimizeRoute).toHaveBeenCalledOnce();
  });
});
