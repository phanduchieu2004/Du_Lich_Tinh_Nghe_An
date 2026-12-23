import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureViews } from '../cau-hinh-giao-dien.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { UserSessionGuard } from '../user-auth/nguoi-dung-xac-thuc-bo-dieu-khien.js';
import {
  UserTravelHistoryApiController,
  UserTravelHistoryPageController,
} from './nguoi-dung-travel-lich-su-bo-dieu-khien.js';
import { UserTravelHistoryService } from './nguoi-dung-travel-lich-su-dich-vu.js';

describe('UserTravelHistoryController', () => {
  let app: INestApplication;
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue(null),
  };
  const travelHistoryService = {
    getHistory: vi.fn().mockResolvedValue([]),
    getVisitedDestinations: vi.fn().mockResolvedValue([]),
    markVisited: vi.fn(),
    addPhoto: vi.fn(),
    readPhoto: vi.fn(),
  };

  beforeEach(async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    travelHistoryService.getHistory.mockResolvedValue([]);
    travelHistoryService.getVisitedDestinations.mockResolvedValue([]);
    travelHistoryService.markVisited.mockReset();
    travelHistoryService.addPhoto.mockReset();
    travelHistoryService.readPhoto.mockReset();
    const moduleRef = await Test.createTestingModule({
      controllers: [
        UserTravelHistoryApiController,
        UserTravelHistoryPageController,
      ],
      providers: [
        UserSessionGuard,
        { provide: UserAuthService, useValue: userAuthService },
        {
          provide: UserTravelHistoryService,
          useValue: travelHistoryService,
        },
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

  it('requires a user session and reads only that user history', async () => {
    await request(app.getHttpServer())
      .get('/api/user/travel-history')
      .expect(401);
    expect(travelHistoryService.getHistory).not.toHaveBeenCalled();

    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });
    travelHistoryService.getHistory.mockResolvedValue([
      {
        id: '3',
        source: 'database',
        destinationId: '44',
        destinationName: 'Bãi biển Cửa Lò',
        latitude: 18.8,
        longitude: 105.7,
        visitOrder: 1,
        visitedAt: '2026-12-05T10:00:00.000Z',
        photos: [],
      },
    ]);

    await request(app.getHttpServer())
      .get('/api/user/travel-history')
      .expect(200)
      .expect('Cache-Control', 'private, no-store')
      .expect(({ body }) => {
        expect(body.visits).toHaveLength(1);
        expect(body.visits[0].destinationName).toBe('Bãi biển Cửa Lò');
      });
    expect(travelHistoryService.getHistory).toHaveBeenCalledWith('18');
  });

  it('validates visit data and uses the signed-in user instead of body identity', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });
    travelHistoryService.markVisited.mockResolvedValue({
      created: true,
      visit: {
        visit_id: '3',
        destination_source: 'database',
        destination_id: '44',
        destination_name: 'Bãi biển Cửa Lò',
        latitude: 18.8,
        longitude: 105.7,
        visit_order: 1,
        visited_at: new Date('2026-12-05T10:00:00.000Z'),
      },
    });

    await request(app.getHttpServer())
      .post('/api/user/travel-history')
      .send({
        source: 'database',
        id: '44',
        name: 'Bãi biển Cửa Lò',
        latitude: 18.8,
        longitude: 105.7,
        userId: 'untrusted-user',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.created).toBe(true);
        expect(body.visit.visitOrder).toBe(1);
      });
    expect(travelHistoryService.markVisited).toHaveBeenCalledWith('18', {
      source: 'database',
      id: '44',
      name: 'Bãi biển Cửa Lò',
      latitude: 18.8,
      longitude: 105.7,
    });

    await request(app.getHttpServer())
      .post('/api/user/travel-history')
      .send({
        source: 'database',
        id: '44',
        name: 'Bãi biển Cửa Lò',
        latitude: 91,
        longitude: 105.7,
      })
      .expect(400);
    expect(travelHistoryService.markVisited).toHaveBeenCalledTimes(1);
  });

  it('uploads and serves photos through authenticated, owner-scoped routes', async () => {
    await request(app.getHttpServer())
      .get('/api/user/travel-history/3/photos/9')
      .expect(401);
    expect(travelHistoryService.readPhoto).not.toHaveBeenCalled();

    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });
    travelHistoryService.addPhoto.mockResolvedValue({
      id: '9',
      mimeType: 'image/png',
      size: 12,
      uploadedAt: '2026-12-05T10:00:00.000Z',
      url: '/api/user/travel-history/3/photos/9',
    });
    travelHistoryService.readPhoto.mockResolvedValue({
      mimeType: 'image/png',
      data: Buffer.from('private-photo'),
    });

    await request(app.getHttpServer())
      .post('/api/user/travel-history/3/photos')
      .attach('photo', Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
        filename: 'visit.png',
        contentType: 'image/png',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.photo.id).toBe('9');
      });
    expect(travelHistoryService.addPhoto).toHaveBeenCalledWith(
      '18',
      '3',
      expect.objectContaining({ mimetype: 'image/png' }),
    );

    await request(app.getHttpServer())
      .get('/api/user/travel-history/3/photos/9')
      .expect(200)
      .expect('Content-Type', /image\/png/u)
      .expect('Cache-Control', 'private, no-store');
    expect(travelHistoryService.readPhoto).toHaveBeenCalledWith('18', '3', '9');
  });

  it('redirects the old history URL into the journey history tab', async () => {
    await request(app.getHttpServer())
      .get('/lich-su-tham-quan')
      .expect(302)
      .expect('Location', '/bat-dau-hanh-trinh?tab=history');
  });
});
