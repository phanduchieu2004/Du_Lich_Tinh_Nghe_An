import { BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';

const driveMocks = vi.hoisted(() => ({
  create: vi.fn(),
  get: vi.fn(),
  list: vi.fn(),
  drive: vi.fn(),
}));

vi.mock('googleapis', () => ({
  google: {
    auth: {
      OAuth2: class {
        setCredentials() {}
      },
    },
    drive: driveMocks.drive,
  },
}));

import { GoogleDriveStorageService } from './google-o-dia-luu-tru-dich-vu.js';

describe('GoogleDriveStorageService', () => {
  const service = new GoogleDriveStorageService();

  beforeEach(() => {
    vi.stubEnv('GOOGLE_DRIVE_FOLDER_ID', 'configured-folder-id');
    vi.stubEnv('GOOGLE_DRIVE_IMAGES_FOLDER_ID', 'configured-folder-id');
    vi.stubEnv(
      'GOOGLE_DRIVE_FIGURES_FOLDER_ID',
      'configured-figures-folder-id',
    );
    vi.stubEnv('GOOGLE_DRIVE_IMAGES360_FOLDER_ID', 'configured-360-folder-id');
    vi.stubEnv('GOOGLE_DRIVE_VIDEO_FOLDER_ID', 'configured-video-folder-id');
    vi.stubEnv('GOOGLE_DRIVE_AUDIO_FOLDER_ID', 'configured-audio-folder-id');
    vi.stubEnv(
      'GOOGLE_DRIVE_ARTIFACTS_FOLDER_ID',
      'configured-artifacts-folder-id',
    );
    vi.stubEnv(
      'GOOGLE_DRIVE_AMENITIES_FOLDER_ID',
      'configured-amenities-folder-id',
    );
    vi.stubEnv('GOOGLE_OAUTH_CLIENT_ID', 'client-id');
    vi.stubEnv('GOOGLE_OAUTH_CLIENT_SECRET', 'client-secret');
    vi.stubEnv('GOOGLE_OAUTH_REFRESH_TOKEN', 'refresh-token');
    driveMocks.drive.mockReturnValue({
      files: {
        create: driveMocks.create,
        get: driveMocks.get,
        list: driveMocks.list,
      },
    });
    driveMocks.create.mockReset();
    driveMocks.get.mockReset();
    driveMocks.list.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('uploads images into the configured private Drive folder', async () => {
    const path = join(tmpdir(), `drive-image-${randomUUID()}.jpg`);
    await writeFile(path, 'image bytes');
    driveMocks.create.mockImplementationOnce(async (request) => {
      const stream = request.media.body as Readable;
      await new Promise<void>((resolve, reject) => {
        stream.once('error', reject);
        stream.once('end', resolve);
        stream.resume();
      });
      return {
        data: { id: 'a1b2c3d4e5', mimeType: 'image/jpeg', size: '123' },
      };
    });

    try {
      await expect(
        service.uploadImage({
          path,
          size: 123,
          mimetype: 'image/jpeg',
          originalname: 'sample.jpg',
        }),
      ).resolves.toEqual({
        secureUrl: '/api/media/drive/a1b2c3d4e5',
        resourceType: 'image',
        format: 'jpeg',
        bytes: 123,
      });
      expect(driveMocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          requestBody: {
            name: expect.stringMatching(/^[0-9a-f-]{36}\.jpg$/u),
            parents: ['configured-folder-id'],
          },
          media: expect.objectContaining({ mimeType: 'image/jpeg' }),
        }),
      );
    } finally {
      await unlink(path);
    }
  });

  it('scans configured Drive image folders, including target subfolders', async () => {
    driveMocks.list
      .mockResolvedValueOnce({
        data: {
          files: [
            {
              id: 'target-folder-id',
              name: 'Khu di tich Kim Lien',
              mimeType: 'application/vnd.google-apps.folder',
            },
            {
              id: 'root-image-id',
              name: 'root.jpg',
              mimeType: 'image/jpeg',
              size: '120',
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          files: [
            {
              id: 'target-image-id',
              name: 'kim-lien.jpg',
              mimeType: 'image/jpeg',
              size: '240',
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          files: [
            {
              id: 'panorama-id',
              name: 'panorama.jpg',
              mimeType: 'image/jpeg',
              size: '360',
            },
          ],
        },
      });

    await expect(service.listManagedMedia('image')).resolves.toEqual(
      expect.arrayContaining([
        {
          id: 'target-image-id',
          name: 'kim-lien.jpg',
          mimeType: 'image/jpeg',
          mediaType: 'image',
          size: 240,
          folderPath: 'Ảnh/Khu di tich Kim Lien',
          isPanorama: false,
        },
        {
          id: 'root-image-id',
          name: 'root.jpg',
          mimeType: 'image/jpeg',
          mediaType: 'image',
          size: 120,
          folderPath: 'Ảnh',
          isPanorama: false,
        },
        {
          id: 'panorama-id',
          name: 'panorama.jpg',
          mimeType: 'image/jpeg',
          mediaType: 'image',
          size: 360,
          folderPath: 'Ảnh 360°',
          isPanorama: true,
        },
      ]),
    );
    expect(driveMocks.list).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['figures', 'configured-figures-folder-id', 'Danh nhân'],
    ['artifacts', 'configured-artifacts-folder-id', 'Hiện vật'],
    ['amenities', 'configured-amenities-folder-id', 'Tiện ích'],
  ] as const)(
    'scans only the selected %s Drive folder',
    async (folder, folderId, folderLabel) => {
      driveMocks.list.mockResolvedValueOnce({
        data: {
          files: [
            {
              id: 'selected-image-id',
              name: 'portrait.jpg',
              mimeType: 'image/jpeg',
              size: '120',
            },
          ],
        },
      });

      await expect(
        service.listManagedMedia('image', '', folder),
      ).resolves.toEqual([
        {
          id: 'selected-image-id',
          name: 'portrait.jpg',
          mimeType: 'image/jpeg',
          mediaType: 'image',
          size: 120,
          folderPath: folderLabel,
          isPanorama: false,
        },
      ]);
      expect(driveMocks.list).toHaveBeenCalledWith(
        expect.objectContaining({
          q: `'${folderId}' in parents and trashed = false`,
        }),
      );
    },
  );

  it('rejects unknown Drive catalog folders', async () => {
    await expect(
      service.listManagedMedia('image', '', 'unknown'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(driveMocks.list).not.toHaveBeenCalled();
  });

  it('uploads figure images into the dedicated Drive folder', async () => {
    const path = join(tmpdir(), `drive-figure-${randomUUID()}.jpg`);
    await writeFile(path, 'image bytes');
    driveMocks.create.mockImplementationOnce(async (request) => {
      const stream = request.media.body as Readable;
      await new Promise<void>((resolve, reject) => {
        stream.once('error', reject);
        stream.once('end', resolve);
        stream.resume();
      });
      return {
        data: { id: 'a1b2c3d4e5', mimeType: 'image/jpeg', size: '123' },
      };
    });

    try {
      await service.uploadMedia(
        {
          path,
          size: 123,
          mimetype: 'image/jpeg',
          originalname: 'portrait.jpg',
        },
        'image',
        null,
        'ho-chi-minh',
        'figures',
      );
      expect(driveMocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          requestBody: expect.objectContaining({
            parents: ['configured-figures-folder-id'],
          }),
        }),
      );
    } finally {
      await unlink(path);
    }
  });

  it.each([
    ['amenities', 'configured-amenities-folder-id'],
    ['artifacts', 'configured-artifacts-folder-id'],
  ] as const)(
    'uploads %s images into their dedicated Drive folder',
    async (driveFolder, folderId) => {
      const path = join(tmpdir(), `drive-${driveFolder}-${randomUUID()}.jpg`);
      await writeFile(path, 'image bytes');
      driveMocks.create.mockImplementationOnce(async (request) => {
        const stream = request.media.body as Readable;
        await new Promise<void>((resolve, reject) => {
          stream.once('error', reject);
          stream.once('end', resolve);
          stream.resume();
        });
        return {
          data: { id: 'a1b2c3d4e5', mimeType: 'image/jpeg', size: '123' },
        };
      });

      try {
        await service.uploadMedia(
          {
            path,
            size: 123,
            mimetype: 'image/jpeg',
            originalname: `${driveFolder}.jpg`,
          },
          'image',
          null,
          null,
          driveFolder,
        );
        expect(driveMocks.create).toHaveBeenCalledWith(
          expect.objectContaining({
            requestBody: expect.objectContaining({ parents: [folderId] }),
          }),
        );
      } finally {
        await unlink(path);
      }
    },
  );

  it('uploads images into a location folder under the configured Drive folder', async () => {
    const path = join(tmpdir(), `drive-image-${randomUUID()}.jpg`);
    await writeFile(path, 'image bytes');
    driveMocks.list.mockResolvedValueOnce({ data: { files: [] } });
    driveMocks.create
      .mockResolvedValueOnce({ data: { id: 'location-folder-id' } })
      .mockImplementationOnce(async (request) => {
        const stream = request.media.body as Readable;
        await new Promise<void>((resolve, reject) => {
          stream.once('error', reject);
          stream.once('end', resolve);
          stream.resume();
        });
        return {
          data: { id: 'a1b2c3d4e5', mimeType: 'image/jpeg', size: '123' },
        };
      });

    try {
      await expect(
        service.uploadImage(
          {
            path,
            size: 123,
            mimetype: 'image/jpeg',
            originalname: 'sample.jpg',
          },
          'Khu di tích Kim Liên',
        ),
      ).resolves.toMatchObject({
        secureUrl: '/api/media/drive/a1b2c3d4e5',
        resourceType: 'image',
      });
      expect(driveMocks.list).toHaveBeenCalledWith(
        expect.objectContaining({
          q: expect.stringContaining("'khu-di-tich-kim-lien'"),
        }),
      );
      expect(driveMocks.create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          requestBody: {
            name: 'khu-di-tich-kim-lien',
            mimeType: 'application/vnd.google-apps.folder',
            parents: ['configured-folder-id'],
          },
          fields: 'id',
        }),
      );
      expect(driveMocks.create).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          requestBody: expect.objectContaining({
            parents: ['location-folder-id'],
          }),
        }),
      );
    } finally {
      await unlink(path);
    }
  });

  it.each([
    [
      'audio',
      'audio/mpeg',
      'audio/mpeg',
      'sample.mp3',
      'configured-audio-folder-id',
    ],
    [
      'audio',
      'audio/x-m4a',
      'audio/mp4',
      'sample.m4a',
      'configured-audio-folder-id',
    ],
    [
      'video',
      'video/mp4',
      'video/mp4',
      'sample.mp4',
      'configured-video-folder-id',
    ],
  ] as const)(
    'uploads %s to its configured Drive folder',
    async (mediaType, mimetype, driveMimeType, originalname, folderId) => {
      const path = join(tmpdir(), `drive-media-${randomUUID()}`);
      await writeFile(path, 'media bytes');
      driveMocks.create.mockImplementationOnce(async (request) => {
        const stream = request.media.body as Readable;
        await new Promise<void>((resolve, reject) => {
          stream.once('error', reject);
          stream.once('end', resolve);
          stream.resume();
        });
        return {
          data: { id: 'a1b2c3d4e5', mimeType: driveMimeType, size: '11' },
        };
      });

      try {
        await expect(
          service.uploadMedia(
            { path, size: 11, mimetype, originalname },
            mediaType,
          ),
        ).resolves.toMatchObject({ resourceType: mediaType });
        expect(driveMocks.create).toHaveBeenCalledWith(
          expect.objectContaining({
            requestBody: expect.objectContaining({ parents: [folderId] }),
            media: expect.objectContaining({ mimeType: driveMimeType }),
          }),
        );
      } finally {
        await unlink(path);
      }
    },
  );

  it('uploads 360 images into the dedicated Drive folder', async () => {
    const path = join(tmpdir(), `drive-panorama-${randomUUID()}.jpg`);
    await writeFile(path, 'panorama bytes');
    driveMocks.create.mockImplementationOnce(async (request) => {
      const stream = request.media.body as Readable;
      await new Promise<void>((resolve, reject) => {
        stream.once('error', reject);
        stream.once('end', resolve);
        stream.resume();
      });
      return {
        data: { id: 'a1b2c3d4e5', mimeType: 'image/jpeg', size: '16' },
      };
    });

    try {
      await service.uploadMedia(
        {
          path,
          size: 16,
          mimetype: 'image/jpeg',
          originalname: 'panorama.jpg',
        },
        'image',
        null,
        null,
        'images360',
      );
      expect(driveMocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          requestBody: expect.objectContaining({
            parents: ['configured-360-folder-id'],
          }),
        }),
      );
    } finally {
      await unlink(path);
    }
  });

  it('streams supported media files inside the configured Drive folder', async () => {
    const stream = Readable.from([Buffer.from('image bytes')]);
    driveMocks.get
      .mockResolvedValueOnce({
        data: {
          mimeType: 'image/png',
          size: '11',
          parents: ['configured-folder-id'],
        },
      })
      .mockResolvedValueOnce({ data: stream, status: 200, headers: {} });

    await expect(service.downloadMedia('a1b2c3d4e5')).resolves.toEqual({
      stream,
      mimeType: 'image/png',
      size: 11,
      statusCode: 200,
      contentRange: null,
      contentLength: null,
    });
    expect(driveMocks.get).toHaveBeenCalledTimes(2);
  });

  it('streams audio and video and forwards byte ranges for playback', async () => {
    const stream = Readable.from([Buffer.from('video bytes')]);
    driveMocks.get
      .mockResolvedValueOnce({
        data: {
          mimeType: 'video/mp4',
          size: '20',
          parents: ['configured-folder-id'],
        },
      })
      .mockResolvedValueOnce({
        data: stream,
        status: 206,
        headers: new Headers({
          'content-range': 'bytes 0-10/20',
          'content-length': '11',
        }),
      });

    await expect(
      service.downloadMedia('a1b2c3d4e5', 'bytes=0-10'),
    ).resolves.toEqual({
      stream,
      mimeType: 'video/mp4',
      size: 20,
      statusCode: 206,
      contentRange: 'bytes 0-10/20',
      contentLength: 11,
    });
    expect(driveMocks.get).toHaveBeenLastCalledWith(
      { fileId: 'a1b2c3d4e5', alt: 'media' },
      { responseType: 'stream', headers: { Range: 'bytes=0-10' } },
    );
  });

  it('derives byte range headers when the Drive response omits them', async () => {
    const stream = Readable.from([Buffer.from('video bytes')]);
    driveMocks.get
      .mockResolvedValueOnce({
        data: {
          mimeType: 'video/mp4',
          size: '20',
          parents: ['configured-folder-id'],
        },
      })
      .mockResolvedValueOnce({
        data: stream,
        status: 206,
        headers: new Headers(),
      });

    await expect(
      service.downloadMedia('a1b2c3d4e5', 'bytes=0-10'),
    ).resolves.toMatchObject({
      statusCode: 206,
      contentRange: 'bytes 0-10/20',
      contentLength: 11,
    });
  });

  it('normalizes the legacy M4A MIME type for browser playback', async () => {
    driveMocks.get.mockResolvedValueOnce({
      data: {
        mimeType: 'audio/x-m4a',
        size: '1024',
        parents: ['configured-folder-id'],
      },
    });

    await expect(service.getMediaInfo('a1b2c3d4e5')).resolves.toEqual({
      mimeType: 'audio/mp4',
      mediaType: 'audio',
      size: 1024,
    });
  });

  it('rejects invalid IDs and files outside the configured folder', async () => {
    await expect(service.downloadMedia('not-an-id')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    driveMocks.get
      .mockResolvedValueOnce({
        data: {
          mimeType: 'image/png',
          parents: ['another-folder'],
        },
      })
      .mockResolvedValueOnce({
        data: {
          mimeType: 'application/vnd.google-apps.folder',
          parents: ['different-root'],
        },
      })
      .mockResolvedValueOnce({
        data: {
          mimeType: 'application/vnd.google-apps.folder',
          parents: [],
        },
      });
    await expect(service.downloadMedia('a1b2c3d4e5')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(driveMocks.get).toHaveBeenCalledTimes(3);
  });

  it('serves media inside a location folder directly under the configured folder', async () => {
    driveMocks.get
      .mockResolvedValueOnce({
        data: {
          mimeType: 'image/png',
          size: '11',
          parents: ['location-folder-id'],
        },
      })
      .mockResolvedValueOnce({
        data: {
          mimeType: 'application/vnd.google-apps.folder',
          parents: ['configured-folder-id'],
        },
      });

    await expect(service.getMediaInfo('a1b2c3d4e5')).resolves.toEqual({
      mimeType: 'image/png',
      mediaType: 'image',
      size: 11,
    });
  });

  it('serves media nested under folders within a configured Drive folder', async () => {
    driveMocks.get
      .mockResolvedValueOnce({
        data: {
          mimeType: 'image/png',
          size: '11',
          parents: ['nested-folder-id'],
        },
      })
      .mockResolvedValueOnce({
        data: {
          mimeType: 'application/vnd.google-apps.folder',
          parents: ['location-folder-id'],
        },
      })
      .mockResolvedValueOnce({
        data: {
          mimeType: 'application/vnd.google-apps.folder',
          parents: ['configured-folder-id'],
        },
      });

    await expect(service.getMediaInfo('a1b2c3d4e5')).resolves.toMatchObject({
      mimeType: 'image/png',
      mediaType: 'image',
    });
    expect(driveMocks.get).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['artifact', 'configured-artifacts-folder-id'],
    ['amenity', 'configured-amenities-folder-id'],
  ])('serves images from the configured %s folder', async (_name, folderId) => {
    driveMocks.get.mockResolvedValueOnce({
      data: {
        mimeType: 'image/jpeg',
        size: '123',
        parents: [folderId],
      },
    });

    await expect(service.getMediaInfo('a1b2c3d4e5')).resolves.toEqual({
      mimeType: 'image/jpeg',
      mediaType: 'image',
      size: 123,
    });
  });

  it.each([
    [
      'GOOGLE_DRIVE_FOLDER_ID',
      '1qQp6BTILKK1Z4MD8yj9G9LCQJjvgdtE8',
      'image/jpeg',
      'image',
    ],
    [
      'GOOGLE_DRIVE_IMAGES_FOLDER_ID',
      '1o4Ys1-QfAYkwJLKmQePLyZg-Xoy2_9i2',
      'image/jpeg',
      'image',
    ],
    [
      'GOOGLE_DRIVE_FIGURES_FOLDER_ID',
      '1DZgL_1vJoEzgYv0GfJTD_-MfbmdtGvdt',
      'image/jpeg',
      'image',
    ],
    [
      'GOOGLE_DRIVE_IMAGES360_FOLDER_ID',
      '1hethJ_YxClTx4qreKlgKdowS-0zHocmr',
      'image/jpeg',
      'image',
    ],
    [
      'GOOGLE_DRIVE_VIDEO_FOLDER_ID',
      '1T8RnZRZjhdZ8enEdVs8mzxH0ocvrk-FP',
      'video/mp4',
      'video',
    ],
    [
      'GOOGLE_DRIVE_AUDIO_FOLDER_ID',
      '1TtgKwNvjjLnNMpUhBcgTO__yYqRx2qwB',
      'audio/mpeg',
      'audio',
    ],
    [
      'GOOGLE_DRIVE_ARTIFACTS_FOLDER_ID',
      '1oBXGkx6i1AWQFhugHxnXuqpxVkoegl0P',
      'image/jpeg',
      'image',
    ],
    [
      'GOOGLE_DRIVE_AMENITIES_FOLDER_ID',
      '1LlzO5je0o514aQCM4Ag45HjllIe049bY',
      'image/jpeg',
      'image',
    ],
  ] as const)(
    'uses the configured default folder for %s when its environment variable is missing',
    async (environmentVariable, folderId, mimeType, mediaType) => {
      vi.stubEnv(environmentVariable, '');
      driveMocks.get.mockResolvedValueOnce({
        data: {
          mimeType,
          size: '123',
          parents: [folderId],
        },
      });

      await expect(service.getMediaInfo('a1b2c3d4e5')).resolves.toEqual({
        mimeType,
        mediaType,
        size: 123,
      });
    },
  );

  it('serves images from the configured figure folder', async () => {
    driveMocks.get.mockResolvedValueOnce({
      data: {
        mimeType: 'image/jpeg',
        size: '123',
        parents: ['configured-figures-folder-id'],
      },
    });

    await expect(service.getMediaInfo('a1b2c3d4e5')).resolves.toEqual({
      mimeType: 'image/jpeg',
      mediaType: 'image',
      size: 123,
    });
  });

  it('rejects files that are not images, audio, or video', async () => {
    driveMocks.get.mockResolvedValueOnce({
      data: {
        mimeType: 'application/pdf',
        parents: ['configured-folder-id'],
      },
    });

    await expect(service.getMediaInfo('a1b2c3d4e5')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
