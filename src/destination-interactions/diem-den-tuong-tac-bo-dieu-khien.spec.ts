import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { UserSessionGuard } from '../user-auth/nguoi-dung-xac-thuc-bo-dieu-khien.js';
import { DestinationInteractionsController } from './diem-den-tuong-tac-bo-dieu-khien.js';
import { DestinationInteractionsService } from './diem-den-tuong-tac-dich-vu.js';

describe('DestinationInteractionsController', () => {
  let app: INestApplication;
  const interactionsService = {
    getStats: vi.fn().mockResolvedValue([]),
    getComments: vi.fn().mockResolvedValue([]),
    setLike: vi.fn().mockResolvedValue(undefined),
    setPin: vi.fn().mockResolvedValue(undefined),
    setRating: vi.fn().mockResolvedValue(undefined),
    addComment: vi.fn().mockResolvedValue(undefined),
  };
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue(null),
  };

  beforeEach(async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    interactionsService.getStats.mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      controllers: [DestinationInteractionsController],
      providers: [
        UserSessionGuard,
        { provide: UserAuthService, useValue: userAuthService },
        {
          provide: DestinationInteractionsService,
          useValue: interactionsService,
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('returns batch stats without requiring a signed-in user', async () => {
    const destinations = [{ source: 'database', id: 'place-1' }];
    interactionsService.getStats.mockResolvedValue([
      {
        ...destinations[0],
        likeCount: 2,
        commentCount: 1,
        visitCount: 3,
        ratingCount: 1,
        averageRating: 4,
        visited: false,
        userRating: null,
        liked: false,
        pinned: false,
      },
    ]);

    await request(app.getHttpServer())
      .get('/api/destination-interactions')
      .query({ destinations: JSON.stringify(destinations) })
      .expect(200, {
        authenticated: false,
        interactions: [
          {
            ...destinations[0],
            likeCount: 2,
            commentCount: 1,
            visitCount: 3,
            ratingCount: 1,
            averageRating: 4,
            visited: false,
            userRating: null,
            liked: false,
            pinned: false,
          },
        ],
      });

    expect(interactionsService.getStats).toHaveBeenCalledWith(
      destinations,
      null,
    );
  });

  it('requires authentication for mutations and uses the session user id', async () => {
    await request(app.getHttpServer())
      .put('/api/destination-interactions/like')
      .send({
        source: 'database',
        id: 'place-1',
        liked: true,
        userId: 'untrusted-user',
      })
      .expect(401);

    expect(interactionsService.setLike).not.toHaveBeenCalled();

    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });

    await request(app.getHttpServer())
      .put('/api/destination-interactions/like')
      .send({
        source: 'database',
        id: 'place-1',
        liked: true,
        userId: 'untrusted-user',
      })
      .expect(200, { ok: true });

    expect(interactionsService.setLike).toHaveBeenCalledWith(
      '18',
      { source: 'database', id: 'place-1' },
      true,
    );
  });

  it('lets everyone read comments and lets signed-in users reply to one', async () => {
    const comments = [
      {
        id: '10',
        parentCommentId: null,
        author: 'User',
        content: 'A comment',
        createdAt: '2026-11-26T10:00:00.000Z',
      },
    ];
    interactionsService.getComments.mockResolvedValue(comments);
    await request(app.getHttpServer())
      .get('/api/destination-interactions/comments')
      .query({ source: 'database', id: 'place-1' })
      .expect(200, { comments });

    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });
    await request(app.getHttpServer())
      .post('/api/destination-interactions/comments')
      .send({
        source: 'database',
        id: 'place-1',
        content: 'A reply',
        parentCommentId: '10',
      })
      .expect(201, { ok: true });

    expect(interactionsService.addComment).toHaveBeenCalledWith(
      '18',
      { source: 'database', id: 'place-1' },
      'A reply',
      '10',
    );
  });

  it('rejects invalid destination identities and ratings', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: '18',
      email: 'user@example.com',
      fullName: 'User',
    });

    await request(app.getHttpServer())
      .put('/api/destination-interactions/rating')
      .send({ source: 'unknown', id: 'place-1', rating: 6 })
      .expect(400);

    await request(app.getHttpServer())
      .put('/api/destination-interactions/rating')
      .send({ source: 'database', id: 'place-1', rating: 6 })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/destination-interactions/comments')
      .send({
        source: 'database',
        id: 'place-1',
        content: 'A reply',
        parentCommentId: 'not-an-id',
      })
      .expect(400);

    expect(interactionsService.setRating).not.toHaveBeenCalled();
  });
});
