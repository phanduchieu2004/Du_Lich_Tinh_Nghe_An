import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { AdminAuthService } from './admin-auth.service.js';

describe('AdminAuthService session isolation', () => {
  it('does not recognize an admin session while a user session cookie is present', async () => {
    const service = new AdminAuthService(new ConfigService());
    const request = {
      headers: {
        cookie: 'admin_session=admin-token; user_session=user-token',
      },
    } as Request;

    await expect(service.getAdminForRequest(request)).resolves.toBeNull();
  });

  it('returns database-backed aggregates for the statistics dashboard', async () => {
    const service = new AdminAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          { level: 'zone', total: '2', active: '1' },
          { level: 'sub-zone', total: '3', active: '2' },
          { level: 'point', total: '5', active: '4' },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          { type: 'image', total: '8', active: '7' },
          { type: 'video', total: '2', active: '2' },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ total: '6', active: '5' }] })
      .mockResolvedValueOnce({ rows: [{ total: '4', active: '3' }] })
      .mockResolvedValueOnce({
        rows: [{ month: '2025-01', total: '3' }],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            engagement: {
              totals: {
                likeCount: 1,
                ratingCount: 2,
                averageRating: 4.5,
                commentCount: 3,
                visitCount: 4,
                uniqueVisitors: 2,
                pinCount: 1,
              },
              timeline: [],
              ratingsByScore: [{ rating: 5, total: 2 }],
              areas: [],
              destinations: [],
              festivals: [],
              seasons: [],
              accounts: [],
            },
          },
        ],
      });
    Reflect.set(service, 'pool', { query });

    await expect(service.getStatistics()).resolves.toEqual({
      period: 'month',
      summary: {
        locations: 10,
        activeLocations: 7,
        media: 10,
        activeMedia: 9,
        users: 6,
        activeUsers: 5,
      },
      overview: {
        areas: { total: 5, active: 3 },
        destinations: { total: 5, active: 4 },
        festivals: { total: 4, active: 3 },
        users: { total: 6, active: 5 },
      },
      locationLevels: [
        { level: 'zone', total: 2, active: 1 },
        { level: 'sub-zone', total: 3, active: 2 },
        { level: 'point', total: 5, active: 4 },
      ],
      mediaTypes: [
        { type: 'image', total: 8, active: 7 },
        { type: 'video', total: 2, active: 2 },
      ],
      userRegistrations: [{ month: '2025-01', total: 3 }],
      engagement: {
        totals: {
          likeCount: 1,
          ratingCount: 2,
          averageRating: 4.5,
          commentCount: 3,
          visitCount: 4,
          uniqueVisitors: 2,
          pinCount: 1,
        },
        timeline: [],
        ratingsByScore: [{ rating: 5, total: 2 }],
        areas: [],
        destinations: [],
        festivals: [],
        seasons: [],
        accounts: [],
      },
    });
    expect(query).toHaveBeenCalledTimes(6);
    expect(query.mock.calls[3]?.[0]).toContain('public.vhttdl_le_hoi');
    expect(query.mock.calls[4]?.[0]).toContain("INTERVAL '11 months'");
    expect(query.mock.calls[5]?.[0]).toContain('public.tuong_tac_diem_den');
    expect(query.mock.calls[5]?.[0]).toContain('public.luot_tham_quan');
    expect(query.mock.calls[5]?.[0]).toContain('period_window');
    expect(query.mock.calls[5]?.[0]).toContain('generate_series');
    expect(query.mock.calls[5]?.[0]).toContain(
      '/api/public/events/image?source=festivals&id=',
    );
    expect(query.mock.calls[5]?.[0]).toContain('destination_images AS');
    expect(query.mock.calls[5]?.[0]).toContain(
      'image.image_url AS "imageUrl"',
    );
    expect(query.mock.calls[5]?.[0]).toContain(
      'e.id::text AS "imageDestinationId"',
    );
    expect(query.mock.calls[5]?.[0]).toContain("'imageUrl', area.image_url");
    expect(query.mock.calls[5]?.[0]).toContain(
      "'imageDestinationId', area.image_destination_id",
    );
    expect(query.mock.calls[5]?.[0]).toContain(
      'COALESCE(image.image_url, child_cover.image_url)',
    );
    expect(query.mock.calls[5]?.[1]).toEqual(['month']);
  });

  it('rejects unsupported statistics periods before querying the database', async () => {
    const service = new AdminAuthService(new ConfigService());

    await expect(service.getStatistics('quarter')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('returns account-level ratings and the selected period for interaction details', async () => {
    const service = new AdminAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn().mockResolvedValue({
      rows: [{
        id: 'rating-1',
        type: 'rating',
        accountId: 'user-1',
        accountName: 'Nguyễn An',
        targetName: 'Khu du lịch mẫu',
        rating: 2,
        content: null,
        occurredAt: new Date('2026-12-01T10:00:00.000Z'),
        total: '1',
      }],
    });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.getStatisticsInteractions('week', 'rating', 1),
    ).resolves.toEqual({
      period: 'week',
      type: 'rating',
      page: 1,
      pageSize: 50,
      total: 1,
      rows: [{
        id: 'rating-1',
        type: 'rating',
        accountId: 'user-1',
        accountName: 'Nguyễn An',
        targetName: 'Khu du lịch mẫu',
        rating: 2,
        content: null,
        occurredAt: '2026-12-01T10:00:00.000Z',
      }],
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('public.tuong_tac_diem_den'),
      ['week', 'rating', null, null, false, 50, 0],
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'public.binh_luan_diem_den',
    );
    expect(query.mock.calls[0]?.[0]).toContain('COUNT(*) OVER()');
  });

  it('scopes interaction details to the selected destination and descendants', async () => {
    const service = new AdminAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn().mockResolvedValue({ rows: [] });
    Reflect.set(service, 'pool', { query });

    await service.getStatisticsInteractions('month', 'visit', 1, {
      scope: 'database',
      targetId: '42',
      includeDescendants: 'true',
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('location_scope(location_id, code, level)'),
      ['month', 'visit', 'database', '42', true, 50, 0],
    );
    expect(query.mock.calls[0]?.[0]).toContain('scoped_events AS');
    expect(query.mock.calls[0]?.[0]).toContain('event.destination_id IN');
  });

  it('rejects invalid interaction detail filters without querying the database', async () => {
    const service = new AdminAuthService(new ConfigService());

    await expect(
      service.getStatisticsInteractions('month', 'passwords', 1),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getStatisticsInteractions('month', 'like', 0),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getStatisticsInteractions('month', 'visit', 1, {
        scope: 'database',
        targetId: 'not-an-id',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
