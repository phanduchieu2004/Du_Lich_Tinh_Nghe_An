import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { access, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { MediaUploadService } from './phuong-tien-tai-len-dich-vu.js';
import { GoogleDriveStorageService } from './google-o-dia-luu-tru-dich-vu.js';
import { MediaTranscodeService } from './phuong-tien-chuyen-ma-dich-vu.js';
import { LocalMediaStorageService } from './noi-bo-phuong-tien-luu-tru-dich-vu.js';

describe('MediaUploadService', () => {
  const driveStorage = new GoogleDriveStorageService();
  const mediaTranscodeService = new MediaTranscodeService();
  const localMediaDirectory = join(
    tmpdir(),
    `media-upload-storage-${randomUUID()}`,
  );
  const service = new MediaUploadService(
    driveStorage,
    mediaTranscodeService,
    new LocalMediaStorageService(
      new ConfigService({ MEDIA_STORAGE_DIRECTORY: localMediaDirectory }),
    ),
  );

  async function createFile(
    mimetype = 'image/png',
    originalname = 'sample.png',
    size = 5,
  ): Promise<{
    path: string;
    size: number;
    mimetype: string;
    originalname: string;
  }> {
    const path = join(tmpdir(), `media-upload-${randomUUID()}.tmp`);
    await writeFile(path, 'test');
    return { path, size, mimetype, originalname };
  }

  async function expectFileRemoved(path: string): Promise<void> {
    await expect(access(path)).rejects.toMatchObject({ code: 'ENOENT' });
  }

  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.spyOn(mediaTranscodeService, 'transcode').mockImplementation(
      async (file) => file,
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await rm(localMediaDirectory, { recursive: true, force: true });
  });

  it('rejects file types other than image, audio, or video', async () => {
    const file = await createFile('application/pdf', 'notes.pdf');
    await expect(service.upload(file)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expectFileRemoved(file.path);
  });

  it('uploads images to Drive and returns the website proxy path', async () => {
    const file = await createFile('image/png');
    const uploadMedia = vi
      .spyOn(driveStorage, 'uploadMedia')
      .mockResolvedValue({
        secureUrl: '/api/media/drive/test-drive-file-id',
        resourceType: 'image',
        format: 'png',
        bytes: file.size,
      });

    await expect(
      service.upload(file, 'khu-di-tich-kim-lien'),
    ).resolves.toMatchObject({
      secureUrl: '/api/media/drive/test-drive-file-id',
      resourceType: 'image',
      localUrl: null,
    });
    expect(uploadMedia).toHaveBeenCalledWith(
      file,
      'image',
      'khu-di-tich-kim-lien',
      null,
      null,
    );
    await expectFileRemoved(file.path);
  });

  it('stores audio uploads locally without requiring or calling Google Drive', async () => {
    const file = await createFile('audio/mpeg', 'sample.mp3');
    const uploadMedia = vi.spyOn(driveStorage, 'uploadMedia');

    await expect(
      service.upload(file, null, null, null, 'local'),
    ).resolves.toMatchObject({
      secureUrl: expect.stringMatching(/^\/media-files\/audio\/[a-f0-9]{24}\.mp3$/u),
      localUrl: expect.stringMatching(/^\/media-files\/audio\/[a-f0-9]{24}\.mp3$/u),
      resourceType: 'audio',
      format: 'mp3',
      bytes: file.size,
    });
    expect(uploadMedia).not.toHaveBeenCalled();
    await expectFileRemoved(file.path);
  });

  it('rejects local image uploads and removes the temporary file', async () => {
    const file = await createFile('image/png');
    const uploadMedia = vi.spyOn(driveStorage, 'uploadMedia');

    await expect(
      service.upload(file, null, null, null, 'local'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(uploadMedia).not.toHaveBeenCalled();
    await expectFileRemoved(file.path);
  });

  it('routes audio and video uploads to their Drive folders', async () => {
    for (const media of [
      { type: 'audio' as const, mime: 'audio/mpeg', name: 'tour.mp3' },
      {
        type: 'audio' as const,
        mime: 'application/octet-stream',
        name: 'tour.m4a',
      },
      { type: 'video' as const, mime: 'video/mp4', name: 'tour.mp4' },
    ]) {
      const file = await createFile(media.mime, media.name);
      const uploadMedia = vi
        .spyOn(driveStorage, 'uploadMedia')
        .mockResolvedValue({
          secureUrl: '/api/media/drive/test-drive-file-id',
          resourceType: media.type,
          format: media.type === 'audio' ? 'mpeg' : 'mp4',
          bytes: file.size,
        });

      await expect(service.upload(file)).resolves.toMatchObject({
        resourceType: media.type,
      });
      expect(uploadMedia).toHaveBeenCalledWith(
        file,
        media.type,
        null,
        null,
        null,
      );
      expect(mediaTranscodeService.transcode).toHaveBeenCalledWith(
        file,
        media.type,
      );
      await expectFileRemoved(file.path);
    }
  });

  it('uploads the normalized file and removes source and converted temporaries', async () => {
    const source = await createFile('audio/x-m4a', 'tour.m4a');
    const converted = await createFile('audio/mpeg', 'tour.mp3');
    vi.spyOn(mediaTranscodeService, 'transcode').mockResolvedValue(converted);
    const uploadMedia = vi
      .spyOn(driveStorage, 'uploadMedia')
      .mockResolvedValue({
        secureUrl: '/api/media/drive/test-drive-file-id',
        resourceType: 'audio',
        format: 'mpeg',
        bytes: converted.size,
      });

    await service.upload(source);

    expect(uploadMedia).toHaveBeenCalledWith(
      converted,
      'audio',
      null,
      null,
      null,
    );
    await expectFileRemoved(source.path);
    await expectFileRemoved(converted.path);
  });

  it('routes 360 images to the dedicated Drive folder', async () => {
    const file = await createFile('image/jpeg', 'panorama.jpg');
    const uploadMedia = vi
      .spyOn(driveStorage, 'uploadMedia')
      .mockResolvedValue({
        secureUrl: '/api/media/drive/test-drive-file-id',
        resourceType: 'image',
        format: 'jpeg',
        bytes: file.size,
      });

    await service.upload(file, null, null, 'images360');
    expect(uploadMedia).toHaveBeenCalledWith(
      file,
      'image',
      null,
      null,
      'images360',
    );
    await expectFileRemoved(file.path);
  });

  it('surfaces missing Drive credentials and removes the temporary file', async () => {
    const file = await createFile();
    vi.spyOn(driveStorage, 'uploadMedia').mockRejectedValueOnce(
      new ServiceUnavailableException('OAuth chưa cấu hình.'),
    );

    await expect(service.upload(file)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    await expectFileRemoved(file.path);
  });

  it('allows Drive uploads in production when the API authorizes the admin', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const file = await createFile();
    vi.spyOn(driveStorage, 'uploadMedia').mockResolvedValue({
      secureUrl: '/api/media/drive/test-drive-file-id',
      resourceType: 'image',
      format: 'png',
      bytes: file.size,
    });

    await expect(service.upload(file)).resolves.toMatchObject({
      secureUrl: '/api/media/drive/test-drive-file-id',
    });
    await expectFileRemoved(file.path);
  });
});
