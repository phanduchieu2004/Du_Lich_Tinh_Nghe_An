import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { MediaService } from './phuong-tien-dich-vu.js';
import { GoogleDriveStorageService } from './google-o-dia-luu-tru-dich-vu.js';
import { LocalMediaStorageService } from './noi-bo-phuong-tien-luu-tru-dich-vu.js';

describe('MediaService', () => {
  function createService(
    query: (sql: string, values?: unknown[]) => unknown,
    driveStorage = new GoogleDriveStorageService(),
    localMediaStorage?: LocalMediaStorageService,
  ) {
    const configService = new ConfigService({
      DB_PASSWORD: 'unit-test',
      TEST_DB_SCHEMA: 'public',
    });
    const service = new MediaService(
      configService,
      driveStorage,
      localMediaStorage ?? new LocalMediaStorageService(configService),
    );
    Reflect.set(service, 'pool', {
      query: vi.fn(query),
      end: vi.fn(),
    });
    return service;
  }

  function createDriveReadyLocalStorage(): LocalMediaStorageService {
    const storage = new LocalMediaStorageService(new ConfigService({}));
    vi.spyOn(storage, 'hasLocalFile').mockResolvedValue(true);
    return storage;
  }

  it('prepares local media storage and featured panorama settings at startup', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await service.onModuleInit();

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'ADD COLUMN IF NOT EXISTS duong_dan_local text',
      ),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'CREATE INDEX IF NOT EXISTS "idx_media_catalog_lookup"',
      ),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'CREATE TABLE IF NOT EXISTS "public"."media_feature_settings"',
      ),
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'CREATE TABLE IF NOT EXISTS "public"."media_feature_items"',
      ),
    );
  });

  it('returns a media record by ID for editing', async () => {
    const query = vi.fn(async () => ({
      rows: [{ id: 7, loai_media: 'video' }],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(service.getRow('7')).resolves.toEqual({
      id: 7,
      loai_media: 'video',
    });
    expect(query).toHaveBeenCalledWith(
      'SELECT * FROM "public"."media" WHERE id = $1',
      [7],
    );
  });

  it('filters the 360 image tab to panorama records only', async () => {
    const query = vi.fn(async (sql: string) => ({
      rows: sql.includes('COUNT(*)') ? [{ count: '2' }] : [{ id: 7 }],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(service.getRows('', 1, 'image360')).resolves.toMatchObject({
      total: 2,
      rows: [{ id: 7 }],
    });

    expect(query).toHaveBeenCalledTimes(2);
    for (const [sql] of query.mock.calls) {
      expect(sql).toContain("m.loai_media = 'image' AND m.anh_360 IS TRUE");
    }
  });

  it('filters image records to Google Drive paths for the Drive image tab', async () => {
    const query = vi.fn(async (sql: string) => ({
      rows: sql.includes('COUNT(*)') ? [{ count: '1' }] : [{ id: 8 }],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(
      service.getRows('', 1, 'image', 'drive'),
    ).resolves.toMatchObject({
      total: 1,
      rows: [{ id: 8 }],
    });

    expect(query).toHaveBeenCalledTimes(2);
    for (const [sql] of query.mock.calls) {
      expect(sql).toContain("m.duong_dan_file LIKE '/api/media/drive/%'");
      expect(sql).toContain("m.duong_dan_file ILIKE 'https://drive.google.com/%'");
    }
  });

  it('rejects local image source filtering after local-image removal', async () => {
    const service = createService(vi.fn());

    await expect(
      service.getRows('', 1, 'image', 'local'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects source filters for non-image media', async () => {
    const service = createService(vi.fn());

    await expect(
      service.getRows('', 1, 'video', 'drive'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('joins Drive inventory files with existing media records', async () => {
    const driveStorage = new GoogleDriveStorageService();
    vi.spyOn(driveStorage, 'listManagedMedia').mockResolvedValue([
      {
        id: 'AbCdEf1234567890',
        name: 'kim-lien.jpg',
        mimeType: 'image/jpeg',
        mediaType: 'image',
        size: 120,
        folderPath: 'Ảnh/Kim Lien',
        isPanorama: false,
      },
    ]);
    const query = vi.fn(async () => ({
      rows: [
        {
          id: 8,
          duong_dan_file: '/api/media/drive/AbCdEf1234567890',
          tieu_de: 'Khu di tích Kim Liên',
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage);

    await expect(service.getDriveCatalog('', 1)).resolves.toMatchObject({
      total: 1,
      rows: [
        {
          name: 'kim-lien.jpg',
          url: '/api/media/drive/AbCdEf1234567890',
          mediaRecord: { id: 8, tieu_de: 'Khu di tích Kim Liên' },
        },
      ],
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('duong_dan_file = ANY($2::text[])'),
      ['image', ['/api/media/drive/AbCdEf1234567890']],
    );
  });

  it('passes a selected Drive content folder to the catalog', async () => {
    const driveStorage = new GoogleDriveStorageService();
    const listManagedMedia = vi
      .spyOn(driveStorage, 'listManagedMedia')
      .mockResolvedValue([]);
    const service = createService(vi.fn(), driveStorage);

    await expect(
      service.getDriveCatalog('', 1, 'image', true, 'artifacts'),
    ).resolves.toMatchObject({ rows: [], total: 0 });
    expect(listManagedMedia).toHaveBeenCalledWith('image', '', 'artifacts');
  });

  it('updates a media record to point at its normalized Drive file', async () => {
    const driveStorage = new GoogleDriveStorageService();
    vi.spyOn(driveStorage, 'getMediaInfo').mockResolvedValue({
      mimeType: 'audio/mpeg',
      mediaType: 'audio',
      size: 1024,
    });
    const query = vi.fn(async () => ({
      rows: [{ id: 5, loai_media: 'audio' }],
      rowCount: 1,
    }));
    const localStorage = createDriveReadyLocalStorage();
    const service = createService(query, driveStorage, localStorage);

    await expect(
      service.replaceDriveMediaFile(
        '5',
        '/api/media/drive/AbCdEf1234567890',
        'audio',
      ),
    ).resolves.toEqual({ id: 5, loai_media: 'audio' });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE "public"."media"'),
      [
        '/api/media/drive/AbCdEf1234567890',
        localStorage.driveLocalUrl(
          'AbCdEf1234567890',
          'audio',
          'audio/mpeg',
        ),
        'audio',
        'mpeg',
        1024,
        5,
      ],
    );
  });

  it('matches image names against destinations and ignores unmatched paths', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('"thuc_the_diem_den"')) {
        return {
          rows: [
            {
              id: 42,
              code: 'API-VHTTDL-DS-42',
              name: 'Khu di tích Kim Liên',
              level: 'point',
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });
    const service = createService(query);

    await expect(
      service.matchMediaTargets({
        paths: [
          'Khu di tích Kim Liên/khu-di-tich-kim-lien--12345678.jpg',
          'IMG_0042.jpg',
        ],
      }),
    ).resolves.toEqual([
      {
        path: 'Khu di tích Kim Liên/khu-di-tich-kim-lien--12345678.jpg',
        match: {
          status: 'matched',
          target: {
            targetType: 'destination',
            id: 42,
            code: 'API-VHTTDL-DS-42',
            name: 'Khu di tích Kim Liên',
            category: 'Điểm du lịch',
          },
        },
      },
      { path: 'IMG_0042.jpg', match: { status: 'unmatched' } },
    ]);
  });

  it('rejects invalid target-matching paths before querying the database', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(
      service.matchMediaTargets({ paths: ['valid.jpg', 42] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('detects an existing media record by its exact stored path', async () => {
    const query = vi.fn(async () => ({
      rows: [
        {
          duong_dan_file: '/api/media/drive/0123456789',
          duong_dan_local: null,
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(
      service.checkExistingMediaNames({
        names: ['/api/media/drive/0123456789'],
      }),
    ).resolves.toEqual({
      existingNames: ['/api/media/drive/0123456789'],
    });
  });

  it('allows different paths with the same filename or title', async () => {
    const query = vi.fn(async () => ({
      rows: [
        {
          duong_dan_file: '/media-files/archive/photo.jpg',
          duong_dan_local: null,
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(
      service.checkExistingMediaNames({
        names: ['/media-files/current/photo.jpg'],
      }),
    ).resolves.toEqual({ existingNames: [] });
  });

  it('checks exact paths when importing local media beside a Drive record', async () => {
    const query = vi.fn(async () => ({
      rows: [
        {
          mo_ta: 'Tự động ghép từ: images/photo.jpg',
          tieu_de: 'photo',
          duong_dan_file: '/api/media/drive/0123456789',
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(
      service.checkExistingMediaNames({
        exactOnly: true,
        names: ['/media-files/photo.jpg'],
      }),
    ).resolves.toEqual({ existingNames: [] });
  });

  it('creates media using the existing columns and polymorphic target fields', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."hien_vat"')) {
        return { rows: [{ id: 9 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return { rows: [{ id: 30, ma_thuc_the: '9' }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const service = createService(query);

    await expect(
      service.create({
        targetType: 'artifact',
        targetId: '9',
        loai_media: 'image',
        tieu_de: 'Ảnh hiện vật',
        tieu_de_en: 'Artifact photo',
        duong_dan_file: 'https://res.cloudinary.com/demo/image/upload/item.jpg',
        mo_ta_en: 'English media description',
        trang_thai: true,
      }),
    ).resolves.toEqual({ id: 30, ma_thuc_the: '9' });

    const insert = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insert?.[0]).toContain('"ma_thuc_the", "doi_tuong_loai"');
    expect(insert?.[0]).toContain('"tieu_de_en"');
    expect(insert?.[0]).toContain('"mo_ta_en"');
    expect(insert?.[1]?.slice(0, 5)).toEqual([
      '9',
      'hien_vat',
      'image',
      'Ảnh hiện vật',
      'https://res.cloudinary.com/demo/image/upload/item.jpg',
    ]);
    expect(insert?.[1]?.[6]).toBe('Artifact photo');
    expect(insert?.[1]?.[8]).toBe('English media description');
  });

  it('converts Drive file links to the private image proxy path', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return { rows: [{ id: 32 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const driveStorage = new GoogleDriveStorageService();
    vi.spyOn(driveStorage, 'getMediaInfo').mockResolvedValue({
      mimeType: 'image/jpeg',
      mediaType: 'image',
      size: 123,
    });
    const localStorage = createDriveReadyLocalStorage();
    const service = createService(query, driveStorage, localStorage);

    await service.create({
      targetType: 'destination',
      targetId: 12,
      loai_media: 'image',
      tieu_de: 'Ảnh Drive',
      duong_dan_file:
        'https://drive.google.com/file/d/AbCdEf1234567890/view?usp=sharing',
    });

    const insert = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insert?.[1]?.[4]).toBe('/api/media/drive/AbCdEf1234567890');
    expect(insert?.[1]?.[5]).toBeNull();
  });

  it('detects and stores Drive audio and video types', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return { rows: [{ id: 33 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const driveStorage = new GoogleDriveStorageService();
    vi.spyOn(driveStorage, 'getMediaInfo').mockResolvedValue({
      mimeType: 'audio/mpeg',
      mediaType: 'audio',
      size: 2048,
    });
    const localStorage = createDriveReadyLocalStorage();
    const service = createService(query, driveStorage, localStorage);

    await service.create({
      targetType: 'destination',
      targetId: 12,
      tieu_de: 'Thuyết minh',
      duong_dan_file: 'https://drive.google.com/open?id=AbCdEf1234567890',
    });

    const insert = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insert?.[1]?.slice(2, 6)).toEqual([
      'audio',
      'Thuyết minh',
      '/api/media/drive/AbCdEf1234567890',
      localStorage.driveLocalUrl(
        'AbCdEf1234567890',
        'audio',
        'audio/mpeg',
      ),
    ]);
  });

  it('rejects a selected media type that does not match the Drive file', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const driveStorage = new GoogleDriveStorageService();
    vi.spyOn(driveStorage, 'getMediaInfo').mockResolvedValue({
      mimeType: 'video/mp4',
      mediaType: 'video',
      size: 2048,
    });
    const service = createService(query, driveStorage);

    await expect(
      service.create({
        targetType: 'destination',
        targetId: 12,
        loai_media: 'image',
        duong_dan_file: 'https://drive.google.com/file/d/AbCdEf1234567890/view',
      }),
    ).rejects.toThrow('không khớp');
    expect(
      query.mock.calls.some(([sql]) =>
        sql.includes('INSERT INTO "public"."media"'),
      ),
    ).toBe(false);
  });

  it('rejects a Drive folder URL instead of saving it as an image', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(
      service.create({
        targetType: 'destination',
        targetId: 12,
        loai_media: 'image',
        duong_dan_file:
          'https://drive.google.com/drive/u/1/folders/1CECg-nHTzK0M96J09OaSeggWlZcg4YNt',
      }),
    ).rejects.toThrow('link thư mục Drive');
    expect(query).not.toHaveBeenCalled();
  });

  it('allows multiple media records with the same title for one target', async () => {
    let nextId = 40;
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return {
          rows: [{ id: nextId++, tieu_de: 'Khu di tích Kim Liên' }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });
    const service = createService(query);
    const media = {
      targetType: 'destination',
      targetId: 12,
      loai_media: 'image',
      tieu_de: 'Khu di tích Kim Liên',
      duong_dan_file: 'https://res.cloudinary.com/demo/image/upload/photo.jpg',
    };

    await expect(service.create(media)).resolves.toMatchObject({ id: 40 });
    await expect(service.create(media)).resolves.toMatchObject({ id: 41 });

    expect(
      query.mock.calls.filter(([sql]) =>
        sql.includes('INSERT INTO "public"."media"'),
      ),
    ).toHaveLength(2);
  });

  it('creates festival media with the festival target type', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."vhttdl_le_hoi"')) {
        return { rows: [{ id: 23 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return {
          rows: [
            { id: 31, ma_thuc_the: '23', doi_tuong_loai: 'vhttdl_le_hoi' },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });
    const service = createService(query);

    await expect(
      service.create({
        targetType: 'festival',
        targetId: 23,
        loai_media: 'image',
        tieu_de: 'Lễ hội thử nghiệm',
        duong_dan_file: '/media-files/csdl-vhttdl/le-hoi/test.jpg',
      }),
    ).resolves.toEqual({
      id: 31,
      ma_thuc_the: '23',
      doi_tuong_loai: 'vhttdl_le_hoi',
    });

    const insert = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insert?.[1]?.slice(0, 3)).toEqual(['23', 'vhttdl_le_hoi', 'image']);
  });

  it('creates cultural-event media with the event target type', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."vhttdl_su_kien_van_hoa"')) {
        return { rows: [{ id: 43 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return {
          rows: [
            {
              id: 32,
              ma_thuc_the: '43',
              doi_tuong_loai: 'vhttdl_su_kien_van_hoa',
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });
    const service = createService(query);

    await expect(
      service.create({
        targetType: 'cultural-event',
        targetId: 43,
        loai_media: 'image',
        tieu_de: 'Sự kiện thử nghiệm',
        duong_dan_file: '/media-files/csdl-vhttdl/su-kien-van-hoa/test.jpg',
      }),
    ).resolves.toEqual({
      id: 32,
      ma_thuc_the: '43',
      doi_tuong_loai: 'vhttdl_su_kien_van_hoa',
    });

    const insert = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insert?.[1]?.slice(0, 3)).toEqual([
      '43',
      'vhttdl_su_kien_van_hoa',
      'image',
    ]);
  });

  it('rejects targets that do not exist in the current database', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(
      service.create({
        targetType: 'destination',
        targetId: 999,
        duong_dan_file: 'https://example.com/image.jpg',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(query).toHaveBeenCalledOnce();
  });

  it('rejects invalid numeric metadata before writing', async () => {
    const query = vi.fn(async () => ({ rows: [{ id: 1 }], rowCount: 1 }));
    const service = createService(query);

    await expect(
      service.create({
        targetType: 'destination',
        targetId: 1,
        duong_dan_file: 'https://example.com/image.jpg',
        thu_tu_hien_thi: -1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('stores GPS coordinates and the 360 panorama flag on image records', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return { rows: [{ id: 32, anh_360: true }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const service = createService(query);

    await service.create({
      targetType: 'destination',
      targetId: 12,
      loai_media: 'image',
      duong_dan_file: '/media-files/panorama.jpg',
      anh_360: true,
      vi_do: '18.6815',
      kinh_do: '105.5662',
    });

    const insert = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insert?.[0]).toContain('"anh_360"');
    expect(insert?.[0]).toContain('"vi_do"');
    expect(insert?.[0]).toContain('"kinh_do"');
    expect(insert?.[1]?.slice(13, 16)).toEqual([true, 18.6815, 105.5662]);
  });

  it('returns only public panorama records and their target scene hotspots', async () => {
    const rows = [
      {
        id: 8,
        tieu_de: 'Cổng di tích',
        duong_dan_file: '/api/media/drive/AbCdEf1234567890',
        hotspots: [{ id: 4, targetId: 9, yaw: 35, pitch: -4 }],
      },
    ];
    const query = vi.fn(async () => ({ rows, rowCount: rows.length }));
    const service = createService(query);

    await expect(service.getPublic360Catalog()).resolves.toEqual(rows);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('m.anh_360 IS TRUE'),
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'COALESCE(m.trang_thai, TRUE)',
    );
    expect(query.mock.calls[0]?.[0]).toContain('AS target_id');
    expect(query.mock.calls[0]?.[0]).toContain('AS target_type');
    expect(query.mock.calls[0]?.[0]).toContain('AS has_regular_image');
    expect(query.mock.calls[0]?.[0]).toContain('photo.anh_360 IS NOT TRUE');
    expect(query.mock.calls[0]?.[0]).toContain('ORDER BY m.id DESC');
    expect(query.mock.calls[0]?.[0]).toContain('"media_360_hotspots"');
    expect(query.mock.calls[0]?.[0]).toContain('target.anh_360 IS TRUE');
    expect(query.mock.calls[0]?.[0]).not.toContain('m.duong_dan_local');
    expect(query.mock.calls[0]?.[0]).not.toContain('target.duong_dan_local');
  });

  it('returns selected panorama IDs in display order', async () => {
    const query = vi.fn(async () => ({
      rows: [{ media_id: '9' }, { media_id: '8' }],
      rowCount: 2,
    }));
    const service = createService(query);

    await expect(service.getFeaturedPanoramas()).resolves.toEqual({
      mediaIds: ['9', '8'],
    });
    expect(query.mock.calls[0]?.[0]).toContain('ORDER BY item.display_order');
  });

  it('returns public background media URLs with type and order intact', async () => {
    const query = vi.fn(async () => ({
      rows: [
        {
          id: '8',
          tieu_de: 'Ảnh 360',
          loai_media: 'image',
          anh_360: true,
          duong_dan_file: '/api/media/drive/AbCdEf1234567890',
          thumbnail: null,
        },
        {
          id: '9',
          tieu_de: 'Video biển',
          loai_media: 'video',
          anh_360: false,
          duong_dan_file: '/api/media/drive/QwErTy1234567890',
          thumbnail: '/api/media/drive/ZxCvBn1234567890',
        },
      ],
      rowCount: 2,
    }));
    const service = createService(query);

    await expect(service.getPublicFeaturedBackgroundMedia()).resolves.toEqual({
      items: [
        {
          id: '8',
          title: 'Ảnh 360',
          type: 'image',
          isPanorama: true,
          url: '/api/public/panoramas/360/8/image',
          thumbnailUrl: null,
        },
        {
          id: '9',
          title: 'Video biển',
          type: 'video',
          isPanorama: false,
          url: '/api/public/media/drive/QwErTy1234567890',
          thumbnailUrl: '/api/public/media/drive/ZxCvBn1234567890',
        },
      ],
    });
    expect(query.mock.calls[0]?.[0]).toContain('ORDER BY item.display_order');
  });

  it('saves mixed background media IDs in the selected order', async () => {
    const clientQuery = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const release = vi.fn();
    const service = createService(async () => ({
      rows: [{ id: 8 }, { id: 9 }],
      rowCount: 2,
    }));
    Reflect.set(service, 'pool', {
      query: vi.fn(async () => ({
        rows: [{ id: 8 }, { id: 9 }],
        rowCount: 2,
      })),
      connect: vi.fn(async () => ({ query: clientQuery, release })),
      end: vi.fn(),
    });

    await expect(
      service.setFeaturedBackgroundMedia({ mediaIds: ['9', '8'] }),
    ).resolves.toEqual({ mediaIds: ['9', '8'] });
    expect(clientQuery.mock.calls[2]?.[1]).toEqual([
      'destination-panorama',
      9,
      0,
    ]);
    expect(clientQuery.mock.calls[3]?.[1]).toEqual([
      'destination-panorama',
      8,
      1,
    ]);
    expect(release).toHaveBeenCalledOnce();
  });

  it('replaces featured panoramas in the selected order', async () => {
    const clientQuery = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const release = vi.fn();
    const service = createService(async () => ({
      rows: [{ id: 8 }, { id: 9 }],
      rowCount: 2,
    }));
    Reflect.set(service, 'pool', {
      query: vi.fn(async () => ({
        rows: [{ id: 8 }, { id: 9 }],
        rowCount: 2,
      })),
      connect: vi.fn(async () => ({ query: clientQuery, release })),
      end: vi.fn(),
    });

    await expect(
      service.setFeaturedPanoramas({ mediaIds: ['9', '8'] }),
    ).resolves.toEqual({ mediaIds: ['9', '8'] });
    expect(clientQuery.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      expect.stringContaining('DELETE FROM "public"."media_feature_items"'),
      expect.stringContaining('INSERT INTO "public"."media_feature_items"'),
      expect.stringContaining('INSERT INTO "public"."media_feature_items"'),
      expect.stringContaining('INSERT INTO "public"."media_feature_settings"'),
      'COMMIT',
    ]);
    expect(clientQuery.mock.calls[2]?.[1]).toEqual([
      'destination-panorama',
      9,
      0,
    ]);
    expect(clientQuery.mock.calls[3]?.[1]).toEqual([
      'destination-panorama',
      8,
      1,
    ]);
    expect(release).toHaveBeenCalledOnce();
  });

  it('returns destination cover image IDs in their selected order', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      return {
        rows: [{ media_id: '9' }, { media_id: '8' }],
        rowCount: 2,
      };
    });
    const service = createService(query);

    await expect(service.getDestinationCoverImages('12')).resolves.toEqual({
      mediaIds: ['9', '8'],
    });
    expect(query.mock.calls[1]?.[0]).toContain(
      'ORDER BY item.display_order, item.media_id',
    );
    expect(query.mock.calls[1]?.[1]).toEqual(['destination-cover:12', 12]);
  });

  it('replaces destination cover images in the selected order', async () => {
    const query = vi.fn(async (sql: string) => ({
      rows: sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')
        ? [{ id: 12 }]
        : [{ id: 8 }, { id: 9 }],
      rowCount: 2,
    }));
    const clientQuery = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const release = vi.fn();
    const service = createService(query);
    Reflect.set(service, 'pool', {
      query,
      connect: vi.fn(async () => ({ query: clientQuery, release })),
      end: vi.fn(),
    });

    await expect(
      service.setDestinationCoverImages('12', { mediaIds: ['9', '8'] }),
    ).resolves.toEqual({ mediaIds: ['9', '8'] });
    expect(clientQuery.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      expect.stringContaining('DELETE FROM "public"."media_feature_items"'),
      expect.stringContaining('INSERT INTO "public"."media_feature_items"'),
      expect.stringContaining('INSERT INTO "public"."media_feature_items"'),
      'COMMIT',
    ]);
    expect(clientQuery.mock.calls[2]?.[1]).toEqual([
      'destination-cover:12',
      9,
      0,
    ]);
    expect(clientQuery.mock.calls[3]?.[1]).toEqual([
      'destination-cover:12',
      8,
      1,
    ]);
    expect(release).toHaveBeenCalledOnce();
  });

  it('rejects duplicate and unavailable featured panorama selections', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(
      service.setFeaturedPanoramas({ mediaIds: [8, 8] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.setFeaturedPanoramas({ mediaIds: [8] }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(query).toHaveBeenCalledOnce();
  });

  it('streams only active 360 image records through the public media path', async () => {
    const stream = Readable.from([Buffer.from('panorama bytes')]);
    const download = {
      stream,
      mimeType: 'image/jpeg',
      size: 14,
      statusCode: 200,
      contentRange: null,
      contentLength: 14,
    };
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi
      .spyOn(driveStorage, 'downloadMedia')
      .mockResolvedValue(download);
    const query = vi.fn(async () => ({
      rows: [{ duong_dan_file: '/api/media/drive/AbCdEf1234567890' }],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage);

    await expect(service.getPublic360Media('8', 'bytes=0-13')).resolves.toBe(
      download,
    );
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('AND media.anh_360 IS TRUE'),
      [8],
    );
    expect(query.mock.calls[0]?.[0]).toContain("loai_media = 'image'");
    expect(query.mock.calls[0]?.[0]).toContain(
      'COALESCE(media.trang_thai, TRUE)',
    );
    expect(downloadMedia).toHaveBeenCalledWith(
      'AbCdEf1234567890',
      'bytes=0-13',
    );
  });

  it('does not stream media that is absent from the active 360 catalog', async () => {
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi.spyOn(driveStorage, 'downloadMedia');
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query, driveStorage);

    await expect(service.getPublic360Media('8')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(downloadMedia).not.toHaveBeenCalled();
  });

  it('streams only active non-360 images for public destinations', async () => {
    const download = {
      stream: Readable.from([Buffer.from('photo bytes')]),
      mimeType: 'image/jpeg',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: 11,
    };
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi
      .spyOn(driveStorage, 'downloadMedia')
      .mockResolvedValue(download);
    const query = vi.fn(async () => ({
      rows: [{ duong_dan_file: '/api/media/drive/AbCdEf1234567890' }],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage);

    await expect(
      service.getPublicDestinationImage('4605', 'bytes=0-10'),
    ).resolves.toBe(download);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('media.anh_360 IS NOT TRUE'),
      [4605],
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'COALESCE(destination.trang_thai, TRUE)',
    );
    expect(query.mock.calls[0]?.[0]).toContain('LEFT JOIN LATERAL');
    expect(query.mock.calls[0]?.[0]).toContain('destination.logo');
    expect(query.mock.calls[0]?.[0]).toContain('media.thumbnail');
    expect(query.mock.calls[0]?.[0]).toContain(
      'NULLIF(BTRIM(media.duong_dan_file), \'\')',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'destination.ma_thuc_the',
    );
    expect(query.mock.calls[0]?.[0]).not.toContain(
      'WHEN BTRIM(media.thumbnail)',
    );
    expect(downloadMedia).toHaveBeenCalledWith(
      'AbCdEf1234567890',
      'bytes=0-10',
    );
  });

  it('does not fall back to a local copy when public Drive images are unavailable', async () => {
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi
      .spyOn(driveStorage, 'downloadMedia')
      .mockRejectedValue(new Error('Drive unavailable'));
    const query = vi.fn(async () => ({
      rows: [
        {
          duong_dan_file: '/api/media/drive/AbCdEf1234567890',
          duong_dan_local: '/media-files/photo.png',
          loai_media: 'image',
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage);

    await expect(
      service.getPublicDriveMedia('AbCdEf1234567890'),
    ).rejects.toThrow('Drive unavailable');
    expect(downloadMedia).toHaveBeenCalledWith(
      'AbCdEf1234567890',
      undefined,
    );
  });

  it('serves public images from Drive', async () => {
      const driveDownload = {
        stream: Readable.from([Buffer.from('Drive image')]),
        mimeType: 'image/png',
        size: 11,
        statusCode: 200,
        contentRange: null,
        contentLength: 11,
      };
      const driveStorage = new GoogleDriveStorageService();
      const downloadMedia = vi
        .spyOn(driveStorage, 'downloadMedia')
        .mockResolvedValue(driveDownload);
      const query = vi.fn(async () => ({
        rows: [
          {
            duong_dan_file: '/api/media/drive/AbCdEf1234567890',
            duong_dan_local: '/media-files/photo.png',
            loai_media: 'image',
          },
        ],
        rowCount: 1,
      }));
      const service = createService(query, driveStorage);

      await expect(
        service.getPublicDriveMedia('AbCdEf1234567890'),
      ).resolves.toBe(driveDownload);
      expect(query.mock.calls[0]?.[0]).toContain(
        "COALESCE(media.doi_tuong_loai, 'thuc_the_diem_den') IN",
      );
      expect(downloadMedia).toHaveBeenCalledWith(
        'AbCdEf1234567890',
        undefined,
      );
  });

  it('serves cached public videos locally before trying Google Drive', async () => {
    const localDownload = {
      stream: Readable.from([Buffer.from('local video')]),
      mimeType: 'video/mp4',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: 11,
    };
    const localStorage = new LocalMediaStorageService(new ConfigService({}));
    const downloadLocal = vi
      .spyOn(localStorage, 'localDownload')
      .mockResolvedValue(localDownload);
    const driveStorage = new GoogleDriveStorageService();
    const downloadDrive = vi.spyOn(driveStorage, 'downloadMedia');
    const query = vi.fn(async () => ({
      rows: [
        {
          duong_dan_file: '/api/media/drive/AbCdEf1234567890',
          duong_dan_local: '/media-files/video/AbCdEf1234567890.mp4',
          loai_media: 'video',
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage, localStorage);

    await expect(
      service.getPublicDriveMedia('AbCdEf1234567890'),
    ).resolves.toBe(localDownload);
    expect(downloadLocal).toHaveBeenCalledWith(
      '/media-files/video/AbCdEf1234567890.mp4',
      'video',
      undefined,
    );
    expect(downloadDrive).not.toHaveBeenCalled();
  });

  it('copies existing Drive media once and records its local path', async () => {
    const mediaDirectory = await mkdtemp(join(tmpdir(), 'sync-media-'));
    try {
      const row = {
        id: 12,
        loai_media: 'audio' as const,
        duong_dan_file: '/api/media/drive/AbCdEf1234567890',
        duong_dan_local: null as string | null,
      };
      const query = vi.fn(async (sql: string, values?: unknown[]) => {
        if (sql.includes('SELECT id, loai_media, duong_dan_file')) {
          return { rows: [row], rowCount: 1 };
        }
        row.duong_dan_local = String(values?.[0]);
        return { rows: [], rowCount: 1 };
      });
      const driveStorage = new GoogleDriveStorageService();
      const getMediaInfo = vi
        .spyOn(driveStorage, 'getMediaInfo')
        .mockResolvedValue({
          mimeType: 'audio/mpeg',
          mediaType: 'audio',
          size: 12,
        });
      const downloadMedia = vi
        .spyOn(driveStorage, 'downloadMedia')
        .mockResolvedValue({
          stream: Readable.from([Buffer.from('audio bytes')]),
          mimeType: 'audio/mpeg',
          size: 12,
          statusCode: 200,
          contentRange: null,
          contentLength: 12,
        });
      const localStorage = new LocalMediaStorageService(
        new ConfigService({ MEDIA_STORAGE_DIRECTORY: mediaDirectory }),
      );
      const service = createService(query, driveStorage, localStorage);

      await expect(service.syncDriveMediaToLocal()).resolves.toMatchObject({
        scanned: 1,
        copied: 1,
        skipped: 0,
        failures: [],
      });
      expect(row.duong_dan_local).toBe(
        localStorage.driveLocalUrl(
          'AbCdEf1234567890',
          'audio',
          'audio/mpeg',
        ),
      );

      await expect(service.syncDriveMediaToLocal()).resolves.toMatchObject({
        scanned: 1,
        copied: 0,
        skipped: 1,
        failures: [],
      });
      expect(getMediaInfo).toHaveBeenCalledTimes(2);
      expect(downloadMedia).toHaveBeenCalledTimes(1);
    } finally {
      await rm(mediaDirectory, { recursive: true, force: true });
    }
  });

  it('does not stream photos when a public destination has no regular image', async () => {
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi.spyOn(driveStorage, 'downloadMedia');
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query, driveStorage);

    await expect(service.getPublicDestinationImage('4605')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(downloadMedia).not.toHaveBeenCalled();
  });

  it('serves only associated public event images through supported sources', async () => {
    const download = {
      stream: Readable.from([Buffer.from('event photo bytes')]),
      mimeType: 'image/jpeg',
      size: 17,
      statusCode: 200,
      contentRange: null,
      contentLength: 17,
    };
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi
      .spyOn(driveStorage, 'downloadMedia')
      .mockResolvedValue(download);
    const query = vi.fn(async () => ({
      rows: [{ duong_dan_file: '/api/media/drive/AbCdEf1234567890' }],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage);

    await expect(
      service.getPublicEventImage('festivals', '61', 'bytes=0-10'),
    ).resolves.toBe(download);
    await expect(
      service.getPublicEventImage('cultural-events', '42'),
    ).resolves.toBe(download);

    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0]?.[0]).toContain('"vhttdl_le_hoi"');
    expect(query.mock.calls[0]?.[0]).toContain(
      "media.loai_media = 'image'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'media.anh_360 IS NOT TRUE',
    );
    expect(query.mock.calls[0]?.[1]).toEqual([61, 'vhttdl_le_hoi']);
    expect(query.mock.calls[1]?.[0]).toContain(
      '"vhttdl_su_kien_van_hoa"',
    );
    expect(query.mock.calls[1]?.[1]).toEqual([
      42,
      'vhttdl_su_kien_van_hoa',
    ]);
    expect(downloadMedia).toHaveBeenNthCalledWith(
      1,
      'AbCdEf1234567890',
      'bytes=0-10',
    );

    await expect(
      service.getPublicEventImage('destinations', '61'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('rejects partial or out-of-range image coordinates before database access', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(
      service.create({
        targetType: 'destination',
        targetId: 1,
        loai_media: 'image',
        duong_dan_file: '/media-files/panorama.jpg',
        vi_do: 18.6,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({
        targetType: 'destination',
        targetId: 1,
        loai_media: 'image',
        duong_dan_file: '/media-files/panorama.jpg',
        vi_do: 91,
        kinh_do: 105,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('rejects hotspot angles outside panorama ranges before opening a transaction', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(
      service.replace360Hotspots('7', {
        hotspots: [{ targetMediaId: 8, yaw: 181, pitch: 0 }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('replaces panorama hotspots atomically and returns the saved links', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('FROM "public"."media_360_hotspots"')) {
        return {
          rows: [
            {
              id: 2,
              target_media_id: 8,
              yaw: '35',
              pitch: '-4',
              tieu_de: 'Sang gian trưng bày',
              target_title: 'Gian trưng bày',
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    });
    const clientQuery = vi.fn(async (sql: string) => {
      if (sql.includes('WHERE id = $1 AND loai_media')) {
        return { rows: [{ id: 7 }], rowCount: 1 };
      }
      if (sql.includes('WHERE id = ANY')) {
        return { rows: [{ id: 8 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const release = vi.fn();
    const service = createService(query);
    Reflect.set(service, 'pool', {
      query,
      connect: vi.fn().mockResolvedValue({ query: clientQuery, release }),
      end: vi.fn(),
    });

    await expect(
      service.replace360Hotspots('7', {
        hotspots: [
          {
            targetMediaId: 8,
            yaw: 35,
            pitch: -4,
            title: 'Sang gian trưng bày',
          },
        ],
      }),
    ).resolves.toEqual({
      hotspots: [
        {
          id: 2,
          target_media_id: 8,
          yaw: '35',
          pitch: '-4',
          tieu_de: 'Sang gian trưng bày',
          target_title: 'Gian trưng bày',
        },
      ],
    });

    expect(clientQuery.mock.calls.map(([sql]) => sql)).toEqual(
      expect.arrayContaining([
        'BEGIN',
        expect.stringContaining('DELETE FROM "public"."media_360_hotspots"'),
        expect.stringContaining('INSERT INTO "public"."media_360_hotspots"'),
        'COMMIT',
      ]),
    );
    expect(clientQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."media_360_hotspots"'),
      [7, 8, 35, -4, 'Sang gian trưng bày', 0],
    );
    expect(release).toHaveBeenCalledOnce();
  });

  it('updates submitted fields and preserves fields omitted from the form', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('SELECT id FROM "public"."thuc_the_diem_den"')) {
        return { rows: [{ id: 12 }], rowCount: 1 };
      }
      if (sql.includes('UPDATE "public"."media"')) {
        return { rows: [{ id: 7, ma_thuc_the: '12' }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const service = createService(query);

    await expect(
      service.update('7', {
        targetType: 'destination',
        targetId: 12,
        duong_dan_file: '/uploads/example.jpg',
        tieu_de: 'Ảnh cập nhật',
      }),
    ).resolves.toEqual({ id: 7, ma_thuc_the: '12' });

    const update = query.mock.calls.find(([sql]) =>
      sql.includes('UPDATE "public"."media"'),
    );
    expect(update?.[1]?.[0]).toBe('12');
    expect(update?.[1]?.[1]).toBe('thuc_the_diem_den');
    expect(update?.[1]?.[3]).toBe('/uploads/example.jpg');
    expect(update?.[1]?.at(-1)).toBe(7);
    expect(update?.[0]).not.toContain('"thumbnail" =');
    expect(update?.[0]).not.toContain('"file_3d" =');
    expect(update?.[0]).not.toContain('"so_diem_360" =');
  });

  it('returns a not-found error when deleting a missing record', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(service.delete('123')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('hides only a section-image attachment without deleting its source media', async () => {
    const query = vi.fn(async () => ({ rows: [{ id: 7 }], rowCount: 1 }));
    const service = createService(query);

    await expect(service.hideSectionImage('7')).resolves.toEqual({
      hidden: true,
    });

    const [sql, values] = query.mock.calls[0] ?? [];
    expect(sql).toContain(`DELETE FROM "public"."media"`);
    expect(sql).toContain("loai_media = 'image'");
    expect(sql).toContain('tieu_de ~');
    expect(values).toEqual([7]);
  });

  it('does not hide regular media through the section-image action', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(service.hideSectionImage('7')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('allows removing a video assignment but protects regular video records', async () => {
    const query = vi.fn(async () => ({ rows: [{ id: 8 }], rowCount: 1 }));
    const service = createService(query);

    await expect(service.hideSectionMedia('8')).resolves.toEqual({
      hidden: true,
    });
    expect(query.mock.calls[0]?.[0]).toContain(
      "loai_media IN ('image', 'video')",
    );
    expect(query.mock.calls[0]?.[0]).toContain('tieu_de ~');
    expect(query.mock.calls[0]?.[1]).toEqual([8]);
  });

  it('rejects a regular video record from the section-media removal action', async () => {
    const query = vi.fn(async () => ({ rows: [], rowCount: 0 }));
    const service = createService(query);

    await expect(service.hideSectionMedia('8')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('deletes all image metadata and related panorama settings atomically', async () => {
    const query = vi.fn(async (sql: string) => ({
      rows: [],
      rowCount:
        sql ===
        'DELETE FROM "public"."media" WHERE loai_media = \'image\''
          ? 5
          : 0,
    }));
    const service = createService(vi.fn());
    const release = vi.fn();
    const client = {
      query: vi.fn(query),
      release,
    };
    Reflect.set(service, 'pool', {
      connect: vi.fn().mockResolvedValue(client),
      end: vi.fn(),
    });

    await expect(service.deleteAllImages()).resolves.toEqual({ deleted: 5 });

    expect(client.query.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      `DELETE FROM "public"."media_360_hotspots"
         WHERE source_media_id IN (
           SELECT id FROM "public"."media" WHERE loai_media = 'image'
         )
            OR target_media_id IN (
           SELECT id FROM "public"."media" WHERE loai_media = 'image'
         )`,
      `DELETE FROM "public"."media_feature_items"
         WHERE media_id IN (
           SELECT id FROM "public"."media" WHERE loai_media = 'image'
         )`,
      `DELETE FROM "public"."media_feature_settings"
         WHERE media_id IN (
           SELECT id FROM "public"."media" WHERE loai_media = 'image'
         )`,
      `DELETE FROM "public"."media" WHERE loai_media = 'image'`,
      'COMMIT',
    ]);
    expect(release).toHaveBeenCalledOnce();
  });
});
