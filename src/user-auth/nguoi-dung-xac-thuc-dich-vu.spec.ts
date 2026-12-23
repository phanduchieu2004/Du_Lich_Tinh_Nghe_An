import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserAuthService } from './nguoi-dung-xac-thuc-dich-vu.js';

describe('UserAuthService registration', () => {
  it('adds the nationality column when starting against an existing database', async () => {
    const service = new UserAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn().mockResolvedValue({ rows: [] });
    Reflect.set(service, 'pool', { query });

    await service.onModuleInit();

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'ADD COLUMN IF NOT EXISTS nationality_code VARCHAR(2)',
      ),
    );
  });

  it('stores the selected nationality with a new account', async () => {
    const service = new UserAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [{
          id: '18',
          email: 'new@example.com',
          full_name: 'New User',
          nationality_code: 'VN',
        }],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.register(' New User ', 'NEW@example.com', 'strong-password', 'VN'),
    ).resolves.toMatchObject({
      user: {
        id: '18',
        email: 'new@example.com',
        fullName: 'New User',
        nationalityCode: 'VN',
      },
    });

    expect(query.mock.calls[0]?.[0]).toContain('nationality_code');
    expect(query.mock.calls[0]?.[1]).toEqual([
      'New User',
      'new@example.com',
      expect.any(String),
      'VN',
    ]);
  });

  it('rejects a nationality that is not in the country list', async () => {
    const service = new UserAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn();
    Reflect.set(service, 'pool', { query });

    await expect(
      service.register('New User', 'new@example.com', 'strong-password', 'ZZ'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('rejects invalid nationality changes without querying the database', async () => {
    const service = new UserAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn();
    Reflect.set(service, 'pool', { query });

    await expect(
      service.updateOwnProfile('18', {
        fullName: 'User',
        email: 'user@example.com',
        nationalityCode: 'ZZ',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('requires the current password when a user changes their password', async () => {
    const service = new UserAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn().mockResolvedValue({
      rows: [{ password_hash: 'existing-hash', avatar_url: null }],
    });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.updateOwnProfile('18', {
        fullName: 'User',
        email: 'user@example.com',
        nationalityCode: 'VN',
        newPassword: 'new-strong-password',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('updates the user profile and returns the canonical identity', async () => {
    const service = new UserAuthService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [{ password_hash: 'existing-hash', avatar_url: null }],
      })
      .mockResolvedValueOnce({
        rows: [{
          id: '18',
          email: 'user@example.com',
          full_name: 'Updated User',
          phone: '555-0100',
          nationality_code: 'VN',
          avatar_url: null,
        }],
      });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.updateOwnProfile('18', {
        fullName: ' Updated User ',
        email: 'USER@example.com',
        phone: '555-0100',
        nationalityCode: 'VN',
      }),
    ).resolves.toEqual({
      id: '18',
      email: 'user@example.com',
      fullName: 'Updated User',
      phone: '555-0100',
      nationalityCode: 'VN',
      avatarUrl: null,
    });

    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[1]?.[0]).toContain('nationality_code = $5');
    expect(query.mock.calls[1]?.[1]).toEqual([
      '18',
      'Updated User',
      'user@example.com',
      '555-0100',
      'VN',
      null,
      null,
    ]);
  });
});
