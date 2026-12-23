import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import {
  AreaManagerService,
  type AreaManager,
} from './khu-vuc-quan-ly-dich-vu.js';

const regionalHead: AreaManager = {
  id: 8,
  email: 'manager@example.com',
  displayName: 'Nguyễn Văn A',
  regionId: 3,
  regionName: 'Khu vực mẫu',
  regionCode: 'AREA-03',
  isActive: true,
  position: 'region_manager' as const,
  parentManagerId: null,
  permissions: [
    'areas',
    'places',
    'content',
    'artifacts',
    'amenities',
    'figures',
    'media',
  ],
};

describe('AreaManagerService account password validation', () => {
  it('accepts an 11-character initial password', async () => {
    const service = new AreaManagerService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: 3 }] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 8,
            email: 'manager@example.com',
            regionId: 3,
            isActive: true,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [{ regionName: 'Khu vực mẫu', regionCode: 'AREA-03' }],
      });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.createManager({
        displayName: 'Nguyễn Văn A',
        email: 'manager@example.com',
        password: 'passphrase!',
        regionId: 3,
      }),
    ).resolves.toMatchObject({
      email: 'manager@example.com',
      regionId: 3,
      regionName: 'Khu vực mẫu',
    });
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('(email, display_name, password_hash, region_id)'),
      [
        'manager@example.com',
        'Nguyễn Văn A',
        expect.any(String),
        3,
      ],
    );
  });

  it('updates the display name for an existing manager account', async () => {
    const service = new AreaManagerService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    const query = vi.fn().mockResolvedValue({
      rows: [{ id: 8, displayName: 'Nguyễn Văn A' }],
    });
    Reflect.set(service, 'pool', { query });

    await expect(
      service.updateManagerDisplayName(8, 'Nguyễn Văn A'),
    ).resolves.toEqual({ id: 8, displayName: 'Nguyễn Văn A' });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('SET display_name = $2'),
      [8, 'Nguyễn Văn A'],
    );
  });

  describe('AreaManagerService delegated permissions', () => {
    const request = { headers: {} } as Request;

    it('selects localized area names from the requested language', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue(regionalHead);
      const query = vi.fn().mockResolvedValue({ rows: [] });
      Reflect.set(service, 'pool', { query });

      await expect(service.listAreas(request, 'lo')).resolves.toEqual([]);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("to_jsonb(area)->>'ten_tieng_lao'"),
        [regionalHead.regionId],
      );
    });

    it('searches and returns places in the requested language', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue(regionalHead);
      const query = vi.fn().mockResolvedValue({
        rows: [
          {
            id: 21,
            name: 'ຈຸດໝາຍປາຍທາງ',
            total: '1',
          },
        ],
      });
      Reflect.set(service, 'pool', { query });

      await expect(
        service.listPlaces(request, 'ຈຸດ', '1', undefined, 'lo'),
      ).resolves.toMatchObject({
        rows: [expect.objectContaining({ name: 'ຈຸດໝາຍປາຍທາງ' })],
        total: 1,
      });
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining("to_jsonb(place)->>'ten_tieng_lao'"),
        [regionalHead.regionId, regionalHead.regionId, '%ຈຸດ%', 50, 0],
      );
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY place.id DESC'),
        [regionalHead.regionId, regionalHead.regionId, '%ຈຸດ%', 50, 0],
      );
    });

    it('paginates central manager account listings ten rows at a time', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      const query = vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ total: '17' }] })
        .mockResolvedValueOnce({ rows: [] });
      Reflect.set(service, 'pool', { query });

      await expect(service.listManagers('2')).resolves.toEqual({
        rows: [],
        total: 17,
        page: 2,
        pageSize: 10,
      });
      expect(query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('LIMIT $1 OFFSET $2'),
        [10, 10],
      );
      expect(query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('ORDER BY manager.id DESC'),
        [10, 10],
      );
    });

    it('only lets a regional head manage subordinate accounts', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue({
        ...regionalHead,
        position: 'specialist',
      });

      await expect(service.listSubordinates(request)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('does not let a regional head delegate permissions they do not have', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue({
        ...regionalHead,
        permissions: ['areas'],
      });
      const query = vi.fn();
      Reflect.set(service, 'pool', { query });

      await expect(
        service.createSubordinate(request, {
          email: 'specialist@example.com',
          password: 'passphrase!',
          position: 'specialist',
          permissions: ['media'],
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(query).not.toHaveBeenCalled();
    });

    it('creates subordinate accounts only in the head assigned region', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue(regionalHead);
      const query = vi.fn().mockResolvedValue({
        rows: [
          {
            id: 12,
            email: 'specialist@example.com',
            regionId: 3,
            regionName: 'Khu vực mẫu',
            regionCode: 'AREA-03',
            position: 'specialist',
            parentManagerId: 8,
            permissions: ['media'],
            isActive: true,
          },
        ],
      });
      Reflect.set(service, 'pool', { query });

      await service.createSubordinate(request, {
        displayName: 'Trần Thị B',
        email: 'specialist@example.com',
        password: 'passphrase!',
        position: 'specialist',
        permissions: ['media'],
        regionId: 999,
      });

      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO public.area_manager_accounts'),
        [
          'specialist@example.com',
          'Trần Thị B',
          expect.any(String),
          regionalHead.regionId,
          'specialist',
          regionalHead.id,
          ['media'],
        ],
      );
    });
  });

  describe('area tree management', () => {
    const request = { headers: {} } as Request;

    it('limits listed works to the selected area and its descendants', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue(regionalHead);
      const requireAreaAccess = vi
        .spyOn(service, 'requireAreaAccess')
        .mockResolvedValue();
      const query = vi.fn().mockResolvedValue({
        rows: [
          {
            id: 21,
            code: 'WORK-21',
            name: 'Công trình mẫu',
            category: 'Di tích',
            level: 'destination',
            rank: 'Di tích quốc gia',
            address: 'Xã Kim Liên',
            isActive: true,
            parentCode: 'AREA-03-01',
            areaName: 'Khu vực con',
            total: '51',
          },
        ],
      });
      Reflect.set(service, 'pool', { query });

      await expect(
        service.listPlaces(request, '', '2', '12'),
      ).resolves.toMatchObject({
        rows: [{ id: 21, parentCode: 'AREA-03-01' }],
        total: 51,
        page: 2,
        pageSize: 50,
      });

      expect(requireAreaAccess).toHaveBeenCalledWith(request, 12);
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('selected_area_tree'),
        [regionalHead.regionId, 12, 50, 50],
      );
      expect(query.mock.calls[0]?.[0]).toContain(
        'place.cap_xep_hang AS rank',
      );
      expect(query.mock.calls[0]?.[0]).toContain(
        'place.dia_chi_hien_hanh AS address',
      );
    });

    it('lets place-only managers read and filter their assigned area tree', async () => {
      const service = new AreaManagerService(
        new ConfigService({ DB_PASSWORD: 'test-password' }),
      );
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue({
        ...regionalHead,
        permissions: ['places'],
      });
      const query = vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ id: 3 }] })
        .mockResolvedValueOnce({ rows: [{ id: 12 }] });
      Reflect.set(service, 'pool', { query });

      await service.listAreas(request);
      await service.requireAreaAccess(request, 12);

      expect(query).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('WITH RECURSIVE area_tree'),
        [regionalHead.regionId],
      );
      expect(query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('WITH RECURSIVE area_tree'),
        [regionalHead.regionId, 12],
      );
    });

    it('does not list works for an area outside the assigned scope', async () => {
      const service = new AreaManagerService(new ConfigService());
      vi.spyOn(service, 'getManagerForRequest').mockResolvedValue(regionalHead);
      vi.spyOn(service, 'requireAreaAccess').mockRejectedValue(
        new NotFoundException('outside assigned area'),
      );
      const query = vi.fn();
      Reflect.set(service, 'pool', { query });

      await expect(
        service.listPlaces(request, '', '1', '999'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(query).not.toHaveBeenCalled();
    });

  });

  it('rejects passwords shorter than eight characters before querying', async () => {
    const service = new AreaManagerService(new ConfigService());
    const query = vi.fn();
    Reflect.set(service, 'pool', { query });

    await expect(
      service.createManager({
        email: 'manager@example.com',
        password: 'short7!',
        regionId: 3,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });
});
