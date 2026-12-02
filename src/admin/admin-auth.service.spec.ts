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
      });
    Reflect.set(service, 'pool', { query });

    await expect(service.getStatistics()).resolves.toEqual({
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
    });
    expect(query).toHaveBeenCalledTimes(5);
    expect(query.mock.calls[3]?.[0]).toContain('public.vhttdl_le_hoi');
    expect(query.mock.calls[4]?.[0]).toContain("INTERVAL '11 months'");
  });
});
