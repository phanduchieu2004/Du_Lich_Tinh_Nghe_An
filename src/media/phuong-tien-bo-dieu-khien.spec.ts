import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { unlink } from 'node:fs/promises';
import { Readable } from 'node:stream';
import type { Request, Response } from 'express';
import request from 'supertest';
import {
  DriveMediaController,
  AreaManagerProposalMediaUploadController,
  MediaController,
  MediaAccessGuard,
  MediaPageController,
  PublicDestinationImageController,
  PublicEventImageController,
  PublicMediaController,
  PublicPanoramaController,
} from './phuong-tien-bo-dieu-khien.js';
import { AdminSessionGuard } from '../admin/quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { AreaManagerSessionGuard } from '../admin/khu-vuc-quan-ly-bo-dieu-khien.js';
import { AreaManagerService } from '../admin/khu-vuc-quan-ly-dich-vu.js';
import { MediaService } from './phuong-tien-dich-vu.js';
import { GoogleDriveStorageService } from './google-o-dia-luu-tru-dich-vu.js';
import {
  MediaUploadService,
  type UploadedMediaFile,
} from './phuong-tien-tai-len-dich-vu.js';
import { MediaNormalizationService } from './phuong-tien-chuan-hoa-dich-vu.js';
import { LocalMediaCatalogService } from './noi-bo-phuong-tien-danh-muc-dich-vu.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';
import { configureViews } from '../cau-hinh-giao-dien.js';

describe('MediaController', () => {
  let app: INestApplication;
  const mediaService = {
    getRows: vi.fn().mockResolvedValue({
      rows: [{ id: 4, tieu_de: 'Ảnh mẫu' }],
      total: 1,
      page: 1,
      pageSize: 24,
    }),
    getDriveCatalog: vi.fn().mockResolvedValue({
      rows: [{ id: 'drive-file-1', name: 'photo.jpg' }],
      total: 1,
      page: 1,
      pageSize: 24,
    }),
    getRow: vi.fn().mockResolvedValue({ id: 7, loai_media: 'video' }),
    getTargets: vi.fn().mockResolvedValue([]),
    get360Panoramas: vi.fn().mockResolvedValue([]),
    getFeaturedPanoramas: vi.fn().mockResolvedValue({ mediaIds: ['8', '9'] }),
    setFeaturedPanoramas: vi.fn().mockResolvedValue({ mediaIds: ['9', '8'] }),
    getFeaturedBackgroundMedia: vi
      .fn()
      .mockResolvedValue({ mediaIds: ['9', '8'] }),
    setFeaturedBackgroundMedia: vi
      .fn()
      .mockResolvedValue({ mediaIds: ['8', '9'] }),
    getPublicFeaturedBackgroundMedia: vi
      .fn()
      .mockResolvedValue({ items: [{ id: '9', type: 'video' }] }),
    getDestinationCoverImages: vi
      .fn()
      .mockResolvedValue({ mediaIds: ['8', '9'] }),
    setDestinationCoverImages: vi
      .fn()
      .mockResolvedValue({ mediaIds: ['9', '8'] }),
    get360Hotspots: vi.fn().mockResolvedValue([]),
    getPublic360Catalog: vi.fn().mockResolvedValue([]),
    getPublic360Media: vi.fn().mockResolvedValue({
      stream: Readable.from([Buffer.from('image bytes')]),
      mimeType: 'image/jpeg',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: 11,
    }),
    getPublicDestinationImage: vi.fn().mockResolvedValue({
      stream: Readable.from([Buffer.from('photo bytes')]),
      mimeType: 'image/jpeg',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: 11,
    }),
    getPublicEventImage: vi.fn().mockResolvedValue({
      stream: Readable.from([Buffer.from('event photo bytes')]),
      mimeType: 'image/jpeg',
      size: 17,
      statusCode: 200,
      contentRange: null,
      contentLength: 17,
    }),
    replace360Hotspots: vi.fn().mockResolvedValue({ hotspots: [] }),
    getUploadFolder: vi.fn().mockResolvedValue('khu-di-tich-kim-lien'),
    matchMediaTargets: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockResolvedValue({ id: 5 }),
    update: vi.fn().mockResolvedValue({ id: 5 }),
    delete: vi.fn().mockResolvedValue({ deleted: true }),
    deleteAllImages: vi.fn().mockResolvedValue({ deleted: 12 }),
  };
  const mediaUploadService = {
    upload: vi.fn(async (file?: UploadedMediaFile) => {
      if (file) await unlink(file.path);
      return { secureUrl: 'https://example.com/a.jpg' };
    }),
  };
  const mediaNormalizationService = {
    normalize: vi.fn().mockResolvedValue({ id: 7, loai_media: 'video' }),
  };
  const localMediaCatalogService = {
    scan: vi.fn().mockResolvedValue([{ name: 'tour.mp3' }]),
    list: vi.fn().mockResolvedValue({
      rows: [
        {
          name: 'tour.mp3',
          url: '/media-files/audio/tour.mp3',
          mediaType: 'audio',
          source: 'Âm thanh',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 60,
    }),
  };
  const googleDriveStorage = {
    uploadImage: vi.fn(),
    getMediaInfo: vi.fn(),
    downloadMedia: vi.fn(),
  };
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    } as { id: string; email: string } | null),
  };
  const areaManagerService = {
    requireManager: vi.fn().mockResolvedValue({
      permissions: ['media'],
    }),
    requirePlaceAccess: vi.fn().mockResolvedValue({
      permissions: ['media'],
    }),
  };
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      fullName: 'Test User',
    }),
  };

  beforeEach(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    userAuthService.getUserForRequest.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      fullName: 'Test User',
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [
        MediaPageController,
        MediaController,
        AreaManagerProposalMediaUploadController,
        PublicPanoramaController,
        PublicMediaController,
        PublicDestinationImageController,
        PublicEventImageController,
        DriveMediaController,
      ],
      providers: [
        MediaAccessGuard,
        AreaManagerSessionGuard,
        AdminSessionGuard,
        UserOrAdminSessionGuard,
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: AreaManagerService, useValue: areaManagerService },
        { provide: UserAuthService, useValue: userAuthService },
        { provide: MediaService, useValue: mediaService },
        { provide: MediaUploadService, useValue: mediaUploadService },
        {
          provide: MediaNormalizationService,
          useValue: mediaNormalizationService,
        },
        {
          provide: LocalMediaCatalogService,
          useValue: localMediaCatalogService,
        },
        { provide: GoogleDriveStorageService, useValue: googleDriveStorage },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureViews(app as NestExpressApplication);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('renders media controls without the standalone page heading in embedded mode', async () => {
    const response = await request(app.getHttpServer())
      .get('/media?embed=1')
      .expect(200);

    expect(response.text).toContain('class="embedded-manager"');
    expect(response.text).toContain('id="rows"');
    expect(response.text).toContain('id="addButton"');
    expect(response.text).toContain('id="batchButton"');
    expect(response.text).toContain('id="chooseLocalFile"');
    expect(response.text).toContain('id="chooseDriveFile"');
    expect(response.text).toContain('id="autoImportButton"');
    expect(response.text).toContain('id="localMediaDialog"');
    expect(response.text).toContain('id="driveMediaDialog"');
    expect(response.text).toContain('id="storageProvider"');
    expect(response.text).toContain('Ảnh Drive');
    expect(response.text).not.toContain('Ảnh local');
    expect(response.text).toContain('id="imageGallery"');
    expect(response.text).not.toContain('<h1>Thư viện media</h1>');
    expect(response.text).not.toContain('<h1>Quản lý media</h1>');
    expect(response.text).not.toContain('data-site-navigation');
  });

  it('uploads area-manager replacement media without creating a public media row', async () => {
    const response = await request(app.getHttpServer())
      .post(
        '/api/area-manager/places/44/proposals/media-upload?publicName=proposed.jpg',
      )
      .set('X-Area-Manager-Request', '1')
      .attach('file', Buffer.from('image bytes'), {
        filename: 'proposed.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201, { secureUrl: 'https://example.com/a.jpg' });

    expect(areaManagerService.requirePlaceAccess).toHaveBeenCalledWith(
      expect.any(Object),
      44,
    );
    expect(mediaService.getUploadFolder).toHaveBeenCalledWith(
      'destination',
      44,
    );
    expect(mediaUploadService.upload).toHaveBeenCalledWith(
      expect.objectContaining({ originalname: 'proposed.jpg' }),
      'khu-di-tich-kim-lien',
      'proposed.jpg',
    );
    expect(mediaService.create).not.toHaveBeenCalled();
    expect(response.status).toBe(201);
  });

  it('creates new area-manager media as inactive until proposal approval', async () => {
    mediaService.create.mockResolvedValueOnce({ id: 51, trang_thai: false });
    mediaService.getDriveCatalog.mockResolvedValueOnce({
      rows: [
        {
          id: 'DriveFile123456789',
          name: 'khu-di-tich-kim-lien-audio.m4a',
          mimeType: 'audio/mp4',
          mediaType: 'audio',
          size: 1024,
          folderPath: 'Âm thanh',
          isPanorama: false,
          url: '/api/media/drive/DriveFile123456789',
          mediaRecord: null,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 24,
    });

    await request(app.getHttpServer())
      .post('/api/area-manager/places/44/proposals/media')
      .set('X-Area-Manager-Request', '1')
      .send({
        loai_media: 'audio',
        tieu_de: 'Thuyết minh',
        duong_dan_file: 'https://drive.google.com/file/d/DriveFile123456789/view',
      })
      .expect(201, { id: 51, trang_thai: false });

    expect(mediaService.create).toHaveBeenCalledWith({
      targetType: 'destination',
      targetId: 44,
      loai_media: 'audio',
      tieu_de: 'Thuyết minh',
      duong_dan_file: 'https://drive.google.com/file/d/DriveFile123456789/view',
      duong_dan_local: undefined,
      trang_thai: false,
    });
    expect(mediaService.getDriveCatalog).toHaveBeenCalledWith(
      'khu-di-tich-kim-lien',
      1,
      'audio',
      true,
    );
  });

  it('lists existing Drive audio belonging to the managed place', async () => {
    mediaService.getDriveCatalog.mockResolvedValueOnce({
      rows: [
        {
          id: 'AudioFile123456789',
          name: 'khu-di-tich-kim-lien-audio.m4a',
          mimeType: 'audio/mp4',
          mediaType: 'audio',
          size: 1024,
          folderPath: 'Âm thanh',
          isPanorama: false,
          url: '/api/media/drive/AudioFile123456789',
          mediaRecord: null,
        },
        {
          id: 'OtherAudio1234567',
          name: 'other-place-audio.m4a',
          mimeType: 'audio/mp4',
          mediaType: 'audio',
          size: 1024,
          folderPath: 'Âm thanh',
          isPanorama: false,
          url: '/api/media/drive/OtherAudio1234567',
          mediaRecord: null,
        },
      ],
      total: 2,
      page: 1,
      pageSize: 24,
    });

    await request(app.getHttpServer())
      .get('/api/area-manager/places/44/drive-media-catalog?loai=audio')
      .set('X-Area-Manager-Request', '1')
      .expect(200)
      .expect(({ body }) => {
        expect(body.total).toBe(1);
        expect(body.rows[0]).toMatchObject({
          id: 'AudioFile123456789',
          mediaType: 'audio',
          previewUrl: '/api/public/media/drive/AudioFile123456789',
        });
      });

    expect(mediaService.getDriveCatalog).toHaveBeenCalledWith(
      'khu-di-tich-kim-lien',
      1,
      'audio',
      true,
    );
  });

  it('limits area-manager Drive image choices to the permitted place and content folder', async () => {
    areaManagerService.requirePlaceAccess.mockResolvedValueOnce({
      permissions: ['figures'],
    });
    mediaService.getDriveCatalog.mockResolvedValueOnce({
      rows: [
        {
          id: 'AbCdEf1234567890',
          name: 'ho-chi-minh.jpg',
          folderPath: 'Danh nhân/khu-di-tich-kim-lien',
          url: '/api/media/drive/AbCdEf1234567890',
          mediaRecord: { id: 8, trang_thai: true },
        },
        {
          id: 'OtherFile123456789',
          name: 'other-place.jpg',
          folderPath: 'Danh nhân/other-place',
          url: '/api/media/drive/OtherFile123456789',
          mediaRecord: { id: 9, trang_thai: true },
        },
      ],
      total: 2,
      page: 1,
      pageSize: 2,
    });

    await request(app.getHttpServer())
      .get('/api/area-manager/places/44/drive-catalog?folder=figures')
      .expect(200)
      .expect(({ body }) => {
        expect(body.total).toBe(1);
        expect(body.rows).toHaveLength(1);
        expect(body.rows[0]).toMatchObject({
          id: 'AbCdEf1234567890',
          previewUrl: '/api/public/media/drive/AbCdEf1234567890',
        });
      });

    expect(areaManagerService.requirePlaceAccess).toHaveBeenCalledWith(
      expect.any(Object),
      44,
    );
    expect(mediaService.getDriveCatalog).toHaveBeenCalledWith(
      'khu-di-tich-kim-lien',
      1,
      'image',
      true,
      'figures',
    );
  });

  it.each(['add', 'batch'])(
    'renders the %s dialog without replacing the embedded media page',
    async (dialog) => {
      const response = await request(app.getHttpServer())
        .get(`/media?embed=1&dialog=${dialog}`)
        .expect(200);

      expect(response.text).toContain(
        '<html lang="vi" class="embedded-modal-open">',
      );
      expect(response.text).toContain(
        'html.embedded-modal-open body > main { display: none !important; }',
      );
      expect(response.text).toContain('background: transparent !important;');
      expect(response.text).toContain('display: none !important;');
    },
  );

  it('lists media rows and accepts valid positive page numbers', async () => {
    await request(app.getHttpServer())
      .get('/api/media?q=ảnh&page=1&loai=image')
      .expect(200)
      .expect({
        rows: [{ id: 4, tieu_de: 'Ảnh mẫu' }],
        total: 1,
        page: 1,
        pageSize: 24,
      });
    expect(mediaService.getRows).toHaveBeenCalledWith('ảnh', 1, 'image', '');
  });

  it('filters managed image rows by Drive source', async () => {
    await request(app.getHttpServer())
      .get('/api/media?page=1&loai=image&nguon=drive')
      .expect(200);
    expect(mediaService.getRows).toHaveBeenCalledWith('', 1, 'image', 'drive');
  });

  it('loads one media record for editing from the test data page', async () => {
    await request(app.getHttpServer())
      .get('/api/media/7')
      .expect(200)
      .expect({ id: 7, loai_media: 'video' });
    expect(mediaService.getRow).toHaveBeenCalledWith('7');
  });

  it('keeps the static targets route ahead of the media ID route', async () => {
    await request(app.getHttpServer())
      .get('/api/media/targets')
      .expect(200)
      .expect([]);
    expect(mediaService.getTargets).toHaveBeenCalledOnce();
    expect(mediaService.getRow).not.toHaveBeenCalled();
  });

  it('lists local audio and video files for the picker', async () => {
    await request(app.getHttpServer())
      .get('/api/media/local-files?q=tour&loai=audio&page=1')
      .expect(200)
      .expect({
        rows: [
          {
            name: 'tour.mp3',
            url: '/media-files/audio/tour.mp3',
            mediaType: 'audio',
            source: 'Âm thanh',
          },
        ],
        total: 1,
        page: 1,
        pageSize: 60,
      });
    expect(localMediaCatalogService.list).toHaveBeenCalledWith(
      'tour',
      'audio',
      1,
    );
  });

  it('scans all local media files for automatic discovery', async () => {
    await request(app.getHttpServer())
      .get('/api/media/local-catalog?loai=audio')
      .expect(200)
      .expect([{ name: 'tour.mp3' }]);
    expect(localMediaCatalogService.scan).toHaveBeenCalledWith('', 'audio');
  });

  it('lists managed Drive media for automatic discovery', async () => {
    await request(app.getHttpServer())
      .get('/api/media/drive-files?q=photo&loai=audio&page=1')
      .expect(200)
      .expect({
        rows: [{ id: 'drive-file-1', name: 'photo.jpg' }],
        total: 1,
        page: 1,
        pageSize: 24,
      });
    expect(mediaService.getDriveCatalog).toHaveBeenCalledWith(
      'photo',
      1,
      'audio',
      false,
      '',
    );
  });

  it('scans all configured Drive files for automatic discovery', async () => {
    await request(app.getHttpServer())
      .get('/api/media/drive-catalog?loai=video')
      .expect(200)
      .expect({
        rows: [{ id: 'drive-file-1', name: 'photo.jpg' }],
        total: 1,
        page: 1,
        pageSize: 24,
      });
    expect(mediaService.getDriveCatalog).toHaveBeenCalledWith(
      '',
      1,
      'video',
      true,
      '',
    );
  });

  it('lists 360 panoramas and reads/replaces image navigation hotspots', async () => {
    await request(app.getHttpServer())
      .get('/api/media/panoramas?exclude=7')
      .expect(200)
      .expect([]);
    expect(mediaService.get360Panoramas).toHaveBeenCalledWith('7');

    await request(app.getHttpServer())
      .get('/api/media/featured-panoramas')
      .expect(200)
      .expect({ mediaIds: ['8', '9'] });
    const featuredBody = { mediaIds: ['9', '8'] };
    await request(app.getHttpServer())
      .put('/api/media/featured-panoramas')
      .set('x-admin-request', '1')
      .send(featuredBody)
      .expect(200)
      .expect({ mediaIds: ['9', '8'] });
    expect(mediaService.setFeaturedPanoramas).toHaveBeenCalledWith(
      featuredBody,
    );

    await request(app.getHttpServer())
      .get('/api/media/featured-background')
      .expect(200)
      .expect({ mediaIds: ['9', '8'] });
    const backgroundBody = { mediaIds: ['8', '9'] };
    await request(app.getHttpServer())
      .put('/api/media/featured-background')
      .set('x-admin-request', '1')
      .send(backgroundBody)
      .expect(200)
      .expect({ mediaIds: ['8', '9'] });
    expect(mediaService.setFeaturedBackgroundMedia).toHaveBeenCalledWith(
      backgroundBody,
    );

    await request(app.getHttpServer())
      .get('/api/media/destinations/12/cover-images')
      .set('x-admin-request', '1')
      .expect(200)
      .expect({ mediaIds: ['8', '9'] });
    expect(mediaService.getDestinationCoverImages).toHaveBeenCalledWith('12');
    const coverImagesBody = { mediaIds: ['9', '8'] };
    await request(app.getHttpServer())
      .put('/api/media/destinations/12/cover-images')
      .set('x-admin-request', '1')
      .send(coverImagesBody)
      .expect(200)
      .expect({ mediaIds: ['9', '8'] });
    expect(mediaService.setDestinationCoverImages).toHaveBeenCalledWith(
      '12',
      coverImagesBody,
    );

    await request(app.getHttpServer())
      .get('/api/media/7/hotspots')
      .expect(200)
      .expect([]);
    expect(mediaService.get360Hotspots).toHaveBeenCalledWith('7');

    const body = { hotspots: [{ targetMediaId: 8, yaw: 20, pitch: 0 }] };
    await request(app.getHttpServer())
      .put('/api/media/7/hotspots')
      .set('x-admin-request', '1')
      .send(body)
      .expect(200)
      .expect({ hotspots: [] });
    expect(mediaService.replace360Hotspots).toHaveBeenCalledWith('7', body);
  });

  it('serves the public panorama catalog without requiring a session', async () => {
    const catalog = [{ id: 8, tieu_de: 'Ảnh panorama' }];
    mediaService.getPublic360Catalog
      .mockResolvedValueOnce(catalog)
      .mockResolvedValueOnce(catalog);
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/api/public/panoramas/360')
      .expect(200)
      .expect(catalog);

    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    await request(app.getHttpServer())
      .get('/api/public/panoramas/360')
      .expect(200)
      .expect(catalog);
    expect(mediaService.getPublic360Catalog).toHaveBeenCalledTimes(2);
  });

  it('serves the featured panorama ID without requiring a session', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/api/public/panoramas/360/featured')
      .expect(200)
      .expect({ mediaIds: ['8', '9'] });
    expect(mediaService.getFeaturedPanoramas).toHaveBeenCalledOnce();
  });

  it('serves selected background media without requiring a session', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/api/public/media/featured-background')
      .expect(200)
      .expect({ items: [{ id: '9', type: 'video' }] });
    expect(
      mediaService.getPublicFeaturedBackgroundMedia,
    ).toHaveBeenCalledOnce();
  });

  it('serves published panorama images without requiring a session', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    mediaService.getPublic360Media.mockResolvedValueOnce({
      stream: Readable.from([Buffer.from('image bytes')]),
      mimeType: 'image/jpeg',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: 11,
    });

    await request(app.getHttpServer())
      .get('/api/public/panoramas/360/8/image')
      .expect(200)
      .expect('content-type', 'image/jpeg')
      .expect(
        'cache-control',
        'public, max-age=86400, stale-while-revalidate=604800',
      )
      .expect((response) => {
        expect(response.body.toString()).toBe('image bytes');
      });
    expect(mediaService.getPublic360Media).toHaveBeenCalledWith('8', undefined);
  });

  it('serves regular destination photos without requiring a session', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    mediaService.getPublicDestinationImage.mockResolvedValueOnce({
      stream: Readable.from([Buffer.from('photo bytes')]),
      mimeType: 'image/jpeg',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: 11,
    });

    await request(app.getHttpServer())
      .get('/api/public/destinations/4605/image')
      .expect(200)
      .expect('content-type', 'image/jpeg')
      .expect(
        'cache-control',
        'public, max-age=86400, stale-while-revalidate=604800',
      )
      .expect((response) => {
        expect(response.body.toString()).toBe('photo bytes');
      });
    expect(mediaService.getPublicDestinationImage).toHaveBeenCalledWith(
      '4605',
      undefined,
    );
  });

  it('serves event photos without requiring a session', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/api/public/events/image?source=festivals&id=61')
      .expect(200)
      .expect('content-type', 'image/jpeg')
      .expect(
        'cache-control',
        'public, max-age=86400, stale-while-revalidate=604800',
      )
      .expect((response) => {
        expect(response.body.toString()).toBe('event photo bytes');
      });
    expect(mediaService.getPublicEventImage).toHaveBeenCalledWith(
      'festivals',
      '61',
      undefined,
    );
  });

  it('rejects invalid pagination', async () => {
    await request(app.getHttpServer()).get('/api/media?page=0').expect(400);
    expect(mediaService.getRows).not.toHaveBeenCalled();
  });

  it('matches target locations for file and folder names', async () => {
    const paths = ['Khu di tích Kim Liên/001.jpg'];
    mediaService.matchMediaTargets.mockResolvedValueOnce([
      {
        path: paths[0],
        match: { status: 'unmatched' },
      },
    ]);

    await request(app.getHttpServer())
      .post('/api/media/match-targets')
      .set('x-admin-request', '1')
      .send({ paths })
      .expect(201)
      .expect([{ path: paths[0], match: { status: 'unmatched' } }]);

    expect(mediaService.matchMediaTargets).toHaveBeenCalledWith({ paths });
  });

  it('creates, updates, and deletes media through dedicated routes', async () => {
    await request(app.getHttpServer())
      .post('/api/media')
      .set('x-admin-request', '1')
      .send({ tieu_de: 'Ảnh mới' })
      .expect(201)
      .expect({ id: 5 });
    await request(app.getHttpServer())
      .patch('/api/media/5')
      .set('x-admin-request', '1')
      .send({ tieu_de: 'Ảnh sửa' })
      .expect(200)
      .expect({ id: 5 });
    await request(app.getHttpServer())
      .delete('/api/media/5')
      .set('x-admin-request', '1')
      .expect(200)
      .expect({ deleted: true });
    await request(app.getHttpServer())
      .delete('/api/media/images')
      .set('x-admin-request', '1')
      .expect(200)
      .expect({ deleted: 12 });
    expect(mediaService.deleteAllImages).toHaveBeenCalledOnce();
  });

  it('uploads supported media and rejects documents', async () => {
    await request(app.getHttpServer())
      .post('/api/media/upload')
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('fake image'), {
        filename: 'sample.png',
        contentType: 'image/png',
      })
      .expect(201)
      .expect({ secureUrl: 'https://example.com/a.jpg' });
    expect(mediaUploadService.upload).toHaveBeenCalledWith(
      expect.objectContaining({ mimetype: 'image/png' }),
      null,
    );

    await request(app.getHttpServer())
      .post(
        '/api/media/upload?targetType=destination&targetId=7&storageFolder=images360',
      )
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('fake panorama'), {
        filename: 'panorama.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);
    expect(mediaUploadService.upload).toHaveBeenLastCalledWith(
      expect.objectContaining({ originalname: 'panorama.jpg' }),
      'khu-di-tich-kim-lien',
      null,
      'images360',
    );

    await request(app.getHttpServer())
      .post('/api/media/upload?storageFolder=figures&publicName=ho-chi-minh')
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('fake portrait'), {
        filename: 'ho-chi-minh.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);
    expect(mediaUploadService.upload).toHaveBeenLastCalledWith(
      expect.objectContaining({ originalname: 'ho-chi-minh.jpg' }),
      null,
      'ho-chi-minh',
      'figures',
    );

    await request(app.getHttpServer())
      .post(
        '/api/media/upload?storageFolder=amenities&publicName=amenity-photo',
      )
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('fake amenity image'), {
        filename: 'amenity.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);
    expect(mediaUploadService.upload).toHaveBeenLastCalledWith(
      expect.objectContaining({ originalname: 'amenity.jpg' }),
      null,
      'amenity-photo',
      'amenities',
    );

    await request(app.getHttpServer())
      .post(
        '/api/media/upload?storageFolder=artifacts&publicName=artifact-photo',
      )
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('fake artifact image'), {
        filename: 'artifact.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);
    expect(mediaUploadService.upload).toHaveBeenLastCalledWith(
      expect.objectContaining({ originalname: 'artifact.jpg' }),
      null,
      'artifact-photo',
      'artifacts',
    );

    await request(app.getHttpServer())
      .post('/api/media/upload')
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('document'), {
        filename: 'notes.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    expect(mediaUploadService.upload).toHaveBeenCalledTimes(5);
  });

  it('accepts local audio storage as an upload destination', async () => {
    await request(app.getHttpServer())
      .post('/api/media/upload?storageProvider=local')
      .set('x-admin-request', '1')
      .attach('file', Buffer.from('fake audio'), {
        filename: 'local.mp3',
        contentType: 'audio/mpeg',
      })
      .expect(201);

    expect(mediaUploadService.upload).toHaveBeenCalledWith(
      expect.objectContaining({ originalname: 'local.mp3' }),
      null,
      null,
      null,
      'local',
    );
  });

  it('requires an admin session for media API routes in every environment', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer()).get('/api/media').expect(401);

    vi.stubEnv('NODE_ENV', 'production');
    await request(app.getHttpServer()).get('/api/media').expect(401);
  });

  it('redirects unauthenticated visitors to the admin login', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get('/media')
      .expect(302)
      .expect('location', '/admin/login');
  });

  it('renders the exploration navigation without manager links or the test link', async () => {
    await request(app.getHttpServer())
      .get('/media')
      .expect(200)
      .expect(/class="admin-explore-menu"/)
      .expect(/Bắt đầu hành trình/)
      .expect(/Bảng CSDL/)
      .expect((response) => {
        const navigation = response.text.match(
          /<nav class="main-nav"[^>]*>([\s\S]*?)<\/nav>/,
        )?.[1];
        expect(navigation).toBeDefined();
        expect(navigation).toContain('/kham-pha?section=destinations');
        expect(navigation).toContain('/vr360');
        expect(navigation).not.toContain('href="/media"');
        expect(navigation).not.toContain('href="/cam-nang/quan-ly"');
        expect(response.text).not.toContain('Về trang kiểm thử');
        expect(response.text).not.toContain('href="/test"');
        expect(response.text).not.toContain('Cổng quản trị');
        expect(response.text).toContain('id="adminLogoutButton"');
        expect(response.text).toContain('font-size: 15px');
        expect(response.text).toContain('overflow-x: auto');
        expect(response.text).toContain('/css/atlas-dieu-huong.css');
        expect(response.text.indexOf('class="header-map"')).toBeLessThan(
          response.text.indexOf('id="siteLanguageSwitcher"'),
        );
        expect(response.text.indexOf('id="siteLanguageSwitcher"')).toBeLessThan(
          response.text.indexOf('id="adminLogoutButton"'),
        );
      });
  });

  it('requires an admin CSRF header for production media changes', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer()).get('/api/media').expect(200);
    await request(app.getHttpServer())
      .post('/api/media')
      .send({ tieu_de: 'Ảnh mới' })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/media')
      .set('x-admin-request', '1')
      .send({ tieu_de: 'Ảnh mới' })
      .expect(201);
  });

  it('serves private Drive media through the site in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    googleDriveStorage.downloadMedia.mockResolvedValueOnce({
      stream: Readable.from([Buffer.from('image data')]),
      mimeType: 'image/png',
      size: 10,
      statusCode: 200,
      contentRange: null,
      contentLength: null,
    });

    await request(app.getHttpServer())
      .get('/api/media/drive/0123456789')
      .expect(200)
      .expect('content-type', 'image/png')
      .expect('x-content-type-options', 'nosniff');
    expect(googleDriveStorage.downloadMedia).toHaveBeenCalledWith(
      '0123456789',
      undefined,
    );
  });

  it('requires either an admin or user session to stream Drive media', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get('/api/media/drive/0123456789')
      .expect(401);
    expect(googleDriveStorage.downloadMedia).not.toHaveBeenCalled();
  });

  it('serves Drive images to an authenticated admin in the media portal', async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    googleDriveStorage.downloadMedia.mockResolvedValueOnce({
      stream: Readable.from([Buffer.from('image data')]),
      mimeType: 'image/jpeg',
      size: 10,
      statusCode: 200,
      contentRange: null,
      contentLength: null,
    });

    await request(app.getHttpServer())
      .get('/api/media/drive/0123456789')
      .expect(200)
      .expect('content-type', 'image/jpeg');
    expect(googleDriveStorage.downloadMedia).toHaveBeenCalledWith(
      '0123456789',
      undefined,
    );
  });
  it('exposes media type for Drive links and streams video ranges', async () => {
    googleDriveStorage.getMediaInfo.mockResolvedValueOnce({
      mimeType: 'audio/mpeg',
      mediaType: 'audio',
      size: 1024,
    });
    await request(app.getHttpServer())
      .head('/api/media/drive/0123456789')
      .expect(200)
      .expect('content-type', 'audio/mpeg')
      .expect('content-length', '1024');

    googleDriveStorage.downloadMedia.mockResolvedValueOnce({
      stream: Readable.from([Buffer.from('video bytes')]),
      mimeType: 'video/mp4',
      size: 20,
      statusCode: 206,
      contentRange: 'bytes 0-10/20',
      contentLength: 11,
    });
    await request(app.getHttpServer())
      .get('/api/media/drive/0123456789')
      .set('Range', 'bytes=0-10')
      .expect(206)
      .expect('content-type', 'video/mp4')
      .expect('content-range', 'bytes 0-10/20')
      .expect('content-length', '11');
    expect(googleDriveStorage.downloadMedia).toHaveBeenCalledWith(
      '0123456789',
      'bytes=0-10',
    );
  });

  it('cleans up the Drive stream when the client disconnects before it starts', async () => {
    const stream = new Readable({ read() {} });
    googleDriveStorage.downloadMedia.mockResolvedValueOnce({
      stream,
      mimeType: 'video/mp4',
      size: 20,
      statusCode: 200,
      contentRange: null,
      contentLength: null,
    });
    const controller = app.get(DriveMediaController);
    const disconnectedRequest = {
      aborted: true,
      headers: {},
    } as Request;
    const setStatus = vi.fn();
    const response = {
      destroyed: false,
      writableEnded: false,
      status: setStatus,
      setHeader: vi.fn(),
    } as unknown as Response;

    await controller.showMedia('0123456789', disconnectedRequest, response);

    expect(stream.destroyed).toBe(true);
    expect(setStatus).not.toHaveBeenCalled();
  });

  it('normalizes an existing Drive audio or video for browser playback', async () => {
    await request(app.getHttpServer())
      .post('/api/media/7/normalize')
      .set('x-admin-request', '1')
      .expect(201)
      .expect({ id: 7, loai_media: 'video' });
    expect(mediaNormalizationService.normalize).toHaveBeenCalledWith('7');
  });
});
