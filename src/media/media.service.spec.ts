import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { MediaService } from './media.service.js';
import { GoogleDriveStorageService } from './google-drive-storage.service.js';
import { LocalMediaStorageService } from './local-media-storage.service.js';

describe('MediaService', () => {
  function createService(
    query: (sql: string, values?: unknown[]) => unknown,
    driveStorage = new GoogleDriveStorageService(),
    imageDirectory?: string,
    localMediaStorage?: LocalMediaStorageService,
  ) {
    const configService = new ConfigService({
      DB_PASSWORD: 'unit-test',
      TEST_DB_SCHEMA: 'public',
      ...(imageDirectory ? { MEDIA_IMAGE_DIRECTORY: imageDirectory } : {}),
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

  it('keeps Drive records out of the local image tab', async () => {
    const query = vi.fn(async (sql: string) => ({
      rows: sql.includes('COUNT(*)') ? [{ count: '1' }] : [{ id: 8 }],
      rowCount: 1,
    }));
    const service = createService(query);

    await expect(
      service.getRows('', 1, 'image', 'local'),
    ).resolves.toMatchObject({ rows: [{ id: 8 }] });

    for (const [sql] of query.mock.calls) {
      expect(sql).toContain("m.duong_dan_file LIKE '/media-files/%'");
      expect(sql).not.toContain("m.duong_dan_local LIKE '/media-files/%'");
    }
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
    const service = createService(query, driveStorage, undefined, localStorage);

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

  it('creates a separate local image row when a Drive path is different', async () => {
    const query = vi.fn(async (sql: string) => {
      if (sql.includes('FROM "public"."media"')) {
        return {
          rows: [
            {
              duong_dan_file: '/api/media/drive/0123456789',
              duong_dan_local: null,
              tieu_de: 'photo',
            },
          ],
          rowCount: 1,
        };
      }
      if (sql.includes('FROM "public"."thuc_the_diem_den"')) {
        if (sql.includes('AS code')) {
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
        return { rows: [{ id: 42 }], rowCount: 1 };
      }
      if (sql.includes('INSERT INTO "public"."media"')) {
        return { rows: [{ id: 9 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });
    const localStorage = createDriveReadyLocalStorage();
    const service = createService(
      query,
      new GoogleDriveStorageService(),
      undefined,
      localStorage,
    );

    await expect(
      service.importLocalImages({
        files: [
          { url: '/media-files/Khu-di-tich-Kim-Lien/photo.jpg' },
        ],
      }),
    ).resolves.toEqual({
      created: 1,
      linked: 0,
      existing: 0,
      unmatched: 0,
      ambiguous: 0,
    });

    const insertCall = query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO "public"."media"'),
    );
    expect(insertCall?.[1]).toContain('/media-files/Khu-di-tich-Kim-Lien/photo.jpg');
    expect(insertCall?.[1]).toContain('photo');
    expect(
      query.mock.calls.some(([sql]) =>
        sql.includes('UPDATE "public"."media"'),
      ),
    ).toBe(false);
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
    const service = createService(query, driveStorage, undefined, localStorage);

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
    expect(insert?.[1]?.[5]).toBe(
      localStorage.driveLocalUrl(
        'AbCdEf1234567890',
        'image',
        'image/jpeg',
      ),
    );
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
    const service = createService(query, driveStorage, undefined, localStorage);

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
    expect(query.mock.calls[0]?.[0]).toContain('"media_360_hotspots"');
    expect(query.mock.calls[0]?.[0]).toContain('target.anh_360 IS TRUE');
    expect(query.mock.calls[0]?.[0]).toContain('m.duong_dan_local');
    expect(query.mock.calls[0]?.[0]).toContain('target.duong_dan_local');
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

  it('serves a local 360 copy when explicitly requested', async () => {
    const imageDirectory = await mkdtemp(join(tmpdir(), 'local-panorama-'));
    const imageBytes = Buffer.from('local panorama bytes');
    await writeFile(join(imageDirectory, 'panorama.jpg'), imageBytes);
    const driveStorage = new GoogleDriveStorageService();
    const downloadMedia = vi.spyOn(driveStorage, 'downloadMedia');
    const query = vi.fn(async () => ({
      rows: [
        {
          duong_dan_file: '',
          duong_dan_local: '/media-files/panorama.jpg',
        },
      ],
      rowCount: 1,
    }));
    const service = createService(query, driveStorage, imageDirectory);

    try {
      const media = await service.getPublic360Media('8', undefined, true);
      const chunks: Buffer[] = [];
      for await (const chunk of media.stream) {
        chunks.push(Buffer.from(chunk));
      }

      expect(Buffer.concat(chunks)).toEqual(imageBytes);
      expect(downloadMedia).not.toHaveBeenCalled();
      expect(query.mock.calls[0]?.[0]).toContain('media.duong_dan_local');
    } finally {
      await rm(imageDirectory, { recursive: true, force: true });
    }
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
    expect(downloadMedia).toHaveBeenCalledWith(
      'AbCdEf1234567890',
      'bytes=0-10',
    );
  });

  it('serves local image files for public destinations', async () => {
    const imageDirectory = await mkdtemp(join(tmpdir(), 'media-images-'));
    try {
      const imageBytes = Buffer.from('local image bytes');
      await writeFile(join(imageDirectory, 'photo.png'), imageBytes);
      const driveStorage = new GoogleDriveStorageService();
      const downloadMedia = vi.spyOn(driveStorage, 'downloadMedia');
      const query = vi.fn(async () => ({
        rows: [{ duong_dan_file: '/media-files/photo.png' }],
        rowCount: 1,
      }));
      const service = createService(query, driveStorage, imageDirectory);

      const media = await service.getPublicDestinationImage('4605');
      const chunks: Buffer[] = [];
      for await (const chunk of media.stream) {
        chunks.push(Buffer.from(chunk));
      }

      expect(media.mimeType).toBe('image/png');
      expect(Buffer.concat(chunks)).toEqual(imageBytes);
      expect(downloadMedia).not.toHaveBeenCalled();
    } finally {
      await rm(imageDirectory, { recursive: true, force: true });
    }
  });

  it('serves local image byte ranges without changing Drive behavior', async () => {
    const imageDirectory = await mkdtemp(join(tmpdir(), 'media-images-'));
    try {
      await writeFile(join(imageDirectory, 'photo.jpg'), '0123456789');
      const query = vi.fn(async () => ({
        rows: [{ duong_dan_file: '/media-files/photo.jpg' }],
        rowCount: 1,
      }));
      const service = createService(query, undefined, imageDirectory);
      const media = await service.getPublicDestinationImage('4605', 'bytes=2-5');
      const chunks: Buffer[] = [];
      for await (const chunk of media.stream) {
        chunks.push(Buffer.from(chunk));
      }

      expect(media.statusCode).toBe(206);
      expect(media.contentRange).toBe('bytes 2-5/10');
      expect(Buffer.concat(chunks).toString()).toBe('2345');
    } finally {
      await rm(imageDirectory, { recursive: true, force: true });
    }
  });

  it('falls back to the local copy when public Drive media is unavailable', async () => {
    const imageDirectory = await mkdtemp(join(tmpdir(), 'public-media-images-'));
    try {
      const imageBytes = Buffer.from('local copy');
      await writeFile(join(imageDirectory, 'photo.png'), imageBytes);
      const driveStorage = new GoogleDriveStorageService();
      const downloadMedia = vi
        .spyOn(driveStorage, 'downloadMedia')
        .mockRejectedValue(new Error('Drive should not be requested'));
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
      const service = createService(query, driveStorage, imageDirectory);

      const media = await service.getPublicDriveMedia('AbCdEf1234567890');
      const chunks: Buffer[] = [];
      for await (const chunk of media.stream) {
        chunks.push(Buffer.from(chunk));
      }

      expect(Buffer.concat(chunks)).toEqual(imageBytes);
      expect(downloadMedia).toHaveBeenCalledWith(
        'AbCdEf1234567890',
        undefined,
      );
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('POSITION($1 IN media.duong_dan_file)'),
        [
          'AbCdEf1234567890',
          '/api/media/drive/AbCdEf1234567890',
        ],
      );
    } finally {
      await rm(imageDirectory, { recursive: true, force: true });
    }
  });

  it('prefers Drive over the local copy for public media', async () => {
    const imageDirectory = await mkdtemp(join(tmpdir(), 'public-media-images-'));
    try {
      await writeFile(join(imageDirectory, 'photo.png'), 'local copy');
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
      const service = createService(query, driveStorage, imageDirectory);

      await expect(
        service.getPublicDriveMedia('AbCdEf1234567890'),
      ).resolves.toBe(driveDownload);
      expect(downloadMedia).toHaveBeenCalledWith(
        'AbCdEf1234567890',
        undefined,
      );
    } finally {
      await rm(imageDirectory, { recursive: true, force: true });
    }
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
      const service = createService(
        query,
        driveStorage,
        undefined,
        localStorage,
      );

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
});
