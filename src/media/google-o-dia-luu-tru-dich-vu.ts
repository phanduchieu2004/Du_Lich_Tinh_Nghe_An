import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { google, type drive_v3 } from 'googleapis';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, stat, unlink } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { localMediaRootDirectory } from './noi-bo-phuong-tien-tien-ich.js';
import type { UploadedMediaFile } from './phuong-tien-tai-len-dich-vu.js';

const IMAGE_CACHE_EXTENSIONS: ReadonlyArray<readonly [string, string]> = [
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif'],
  ['.avif', 'image/avif'],
];
const MAX_CACHED_IMAGE_BYTES = 15 * 1024 * 1024;
const MEDIA_INFO_CACHE_TTL_MS = 15 * 60 * 1000;

const DEFAULT_DRIVE_FOLDERS = {
  root: '1qQp6BTILKK1Z4MD8yj9G9LCQJjvgdtE8',
  images: '1o4Ys1-QfAYkwJLKmQePLyZg-Xoy2_9i2',
  figures: '1DZgL_1vJoEzgYv0GfJTD_-MfbmdtGvdt',
  images360: '1hethJ_YxClTx4qreKlgKdowS-0zHocmr',
  video: '1T8RnZRZjhdZ8enEdVs8mzxH0ocvrk-FP',
  audio: '1TtgKwNvjjLnNMpUhBcgTO__yYqRx2qwB',
  artifacts: '1oBXGkx6i1AWQFhugHxnXuqpxVkoegl0P',
  amenities: '1LlzO5je0o514aQCM4Ag45HjllIe049bY',
} as const;

export type DriveMediaFolder =
  'images360' | 'figures' | 'artifacts' | 'amenities';
export type DriveMediaCatalogFolder = 'images' | DriveMediaFolder;

export interface DriveMediaUpload {
  secureUrl: string;
  resourceType: 'image' | 'audio' | 'video';
  format: string | null;
  bytes: number;
}

export interface DriveMediaDownload {
  stream: Readable;
  mimeType: string;
  size: number | null;
  statusCode: number;
  contentRange: string | null;
  contentLength: number | null;
}

export interface DriveMediaInfo {
  mimeType: string;
  mediaType: 'image' | 'audio' | 'video';
  size: number | null;
}

export interface DriveMediaCatalogFile {
  id: string;
  name: string;
  mimeType: string;
  mediaType: DriveMediaInfo['mediaType'];
  size: number | null;
  folderPath: string;
  isPanorama: boolean;
}

@Injectable()
export class GoogleDriveStorageService {
  private driveClient: drive_v3.Drive | undefined;
  private readonly mediaInfoCache = new Map<
    string,
    { info: DriveMediaInfo; expiresAt: number }
  >();
  private readonly inFlightImageCache = new Map<
    string,
    Promise<{ filePath: string; mimeType: string; size: number } | null>
  >();

  private get diskCacheEnabled(): boolean {
    return !process.env.VITEST && process.env.NODE_ENV !== 'test';
  }

  private get imageCacheDirectory(): string {
    return join(
      localMediaRootDirectory(process.env.MEDIA_STORAGE_DIRECTORY),
      'images-cache',
    );
  }

  private cacheHashFor(fileId: string): string {
    return createHash('sha256').update(fileId).digest('hex').slice(0, 24);
  }

  private extensionForImageMime(mimeType: string): string {
    const normalized = mimeType.toLowerCase();
    if (normalized === 'image/png') return '.png';
    if (normalized === 'image/webp') return '.webp';
    if (normalized === 'image/gif') return '.gif';
    if (normalized === 'image/avif') return '.avif';
    return '.jpg';
  }

  private async tryReadCachedImage(
    fileId: string,
  ): Promise<DriveMediaDownload | null> {
    if (!this.diskCacheEnabled) return null;
    if (!/^[A-Za-z0-9_-]{10,200}$/u.test(fileId)) return null;
    const base = this.cacheHashFor(fileId);
    const dir = this.imageCacheDirectory;
    for (const [ext, mimeType] of IMAGE_CACHE_EXTENSIONS) {
      const candidate = join(dir, `${base}${ext}`);
      try {
        const info = await stat(candidate);
        if (info.isFile() && info.size > 0) {
          return {
            stream: createReadStream(candidate),
            mimeType,
            size: info.size,
            statusCode: 200,
            contentRange: null,
            contentLength: info.size,
          };
        }
      } catch {
        // Cache miss for this extension.
      }
    }
    return null;
  }

  async uploadMedia(
    file: UploadedMediaFile,
    mediaType: DriveMediaInfo['mediaType'],
    locationFolder: string | null = null,
    publicName: string | null = null,
    driveFolder: DriveMediaFolder | null = null,
  ): Promise<DriveMediaUpload> {
    const folders = this.driveFolders;
    const folderId =
      mediaType === 'image'
        ? driveFolder
          ? folders[driveFolder]
          : folders.images
        : folders[mediaType];
    try {
      const parentFolderId = locationFolder
        ? await this.getOrCreateLocationFolder(folderId, locationFolder)
        : folderId;
      const extension = extname(file.originalname)
        .toLowerCase()
        .replace(/[^a-z0-9.]/gu, '')
        .slice(0, 20);
      const mimeType = this.mimeTypeForUpload(file, mediaType, extension);
      const response = await this.drive.files.create({
        requestBody: {
          name: `${publicName ? `${this.safeFileName(publicName)}-` : ''}${randomUUID()}${extension}`,
          parents: [parentFolderId],
        },
        media: {
          mimeType,
          body: createReadStream(file.path),
        },
        fields: 'id,mimeType,size',
      });
      const id = response.data.id;
      if (!id) {
        throw new BadGatewayException(
          'Google Drive đã nhận media nhưng không trả về mã tệp.',
        );
      }

      return {
        secureUrl: `/api/media/drive/${encodeURIComponent(id)}`,
        resourceType: mediaType,
        format:
          response.data.mimeType?.split('/')[1] ??
          (extension.replace(/^\./u, '') || null),
        bytes: Number(response.data.size) || file.size,
      };
    } catch (error) {
      if (
        error instanceof BadGatewayException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      throw new BadGatewayException(
        'Không thể tải media lên Google Drive. Hãy kiểm tra cấu hình OAuth và quyền truy cập thư mục.',
      );
    }
  }

  async uploadImage(
    file: UploadedMediaFile,
    locationFolder: string | null = null,
  ): Promise<DriveMediaUpload> {
    return this.uploadMedia(file, 'image', locationFolder);
  }

  async getMediaInfo(fileId: string): Promise<DriveMediaInfo> {
    if (!/^[A-Za-z0-9_-]{10,200}$/u.test(fileId)) {
      throw new BadRequestException('Mã tệp Google Drive không hợp lệ.');
    }

    if (this.diskCacheEnabled) {
      const cached = this.mediaInfoCache.get(fileId);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.info;
      }
    }

    try {
      const metadata = await this.drive.files.get({
        fileId,
        fields: 'id,mimeType,size,parents',
      });
      const driveMimeType = metadata.data.mimeType;
      const mimeType =
        driveMimeType?.toLocaleLowerCase('en-US') === 'audio/x-m4a'
          ? 'audio/mp4'
          : driveMimeType;
      const mediaType = this.mediaTypeFromMimeType(mimeType);
      if (
        !(await this.isManagedDriveParent(
          metadata.data.parents ?? [],
          Object.values(this.driveFolders),
        )) ||
        !mimeType ||
        !mediaType
      ) {
        throw new NotFoundException('Không tìm thấy tệp media.');
      }

      const info: DriveMediaInfo = {
        mimeType,
        mediaType,
        size: metadata.data.size ? Number(metadata.data.size) : null,
      };
      if (this.diskCacheEnabled) {
        this.mediaInfoCache.set(fileId, {
          info,
          expiresAt: Date.now() + MEDIA_INFO_CACHE_TTL_MS,
        });
      }
      return info;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      if (this.responseStatus(error) === 404) {
        throw new NotFoundException('Không tìm thấy tệp media.');
      }
      throw new BadGatewayException(
        'Không thể đọc tệp media từ Google Drive. Hãy kiểm tra cấu hình OAuth và quyền truy cập thư mục.',
      );
    }
  }

  async listManagedMedia(
    mediaType = '',
    search = '',
    folder = '',
  ): Promise<DriveMediaCatalogFile[]> {
    if (
      mediaType &&
      mediaType !== 'image' &&
      mediaType !== 'audio' &&
      mediaType !== 'video'
    ) {
      throw new BadRequestException('Loại media lọc không hợp lệ.');
    }

    const folders = this.driveFolders;
    const imageRoots: Record<
      DriveMediaCatalogFolder,
      { id: string; path: string; isPanorama: boolean }
    > = {
      images: { id: folders.images, path: 'Ảnh', isPanorama: false },
      images360: {
        id: folders.images360,
        path: 'Ảnh 360°',
        isPanorama: true,
      },
      figures: { id: folders.figures, path: 'Danh nhân', isPanorama: false },
      artifacts: { id: folders.artifacts, path: 'Hiện vật', isPanorama: false },
      amenities: { id: folders.amenities, path: 'Tiện ích', isPanorama: false },
    };
    const hasSelectedRoot =
      folder && Object.prototype.hasOwnProperty.call(imageRoots, folder);
    const selectedRoot = hasSelectedRoot
      ? imageRoots[folder as DriveMediaCatalogFolder]
      : undefined;
    if (folder && !selectedRoot) {
      throw new BadRequestException('Thư mục Drive lọc không hợp lệ.');
    }
    if (selectedRoot && mediaType && mediaType !== 'image') {
      throw new BadRequestException(
        'Chỉ ảnh mới có thể lọc theo thư mục nội dung.',
      );
    }
    const roots = selectedRoot
      ? [selectedRoot]
      : [
          ...(mediaType && mediaType !== 'image'
            ? []
            : [
                imageRoots.images,
                imageRoots.images360,
              ]),
          ...(mediaType && mediaType !== 'audio'
            ? []
            : [{ id: folders.audio, path: 'Âm thanh', isPanorama: false }]),
          ...(mediaType && mediaType !== 'video'
            ? []
            : [{ id: folders.video, path: 'Video', isPanorama: false }]),
        ];
    const visited = new Set<string>();
    const files = new Map<string, DriveMediaCatalogFile>();

    const scanFolder = async (
      folderId: string,
      folderPath: string,
      isPanorama: boolean,
    ): Promise<void> => {
      if (visited.has(folderId)) return;
      visited.add(folderId);
      let pageToken: string | undefined;
      do {
        const response = await this.drive.files.list({
          q: `'${folderId}' in parents and trashed = false`,
          pageSize: 1000,
          fields: 'nextPageToken,files(id,name,mimeType,size)',
          ...(pageToken ? { pageToken } : {}),
        });
        for (const file of response.data.files ?? []) {
          if (!file.id || !file.name) continue;
          if (file.mimeType === 'application/vnd.google-apps.folder') {
            await scanFolder(file.id, `${folderPath}/${file.name}`, isPanorama);
            continue;
          }

          const normalizedMimeType =
            file.mimeType?.toLocaleLowerCase('en-US') === 'audio/x-m4a'
              ? 'audio/mp4'
              : file.mimeType?.toLocaleLowerCase('en-US');
          const detectedType = this.mediaTypeFromMimeType(normalizedMimeType);
          if (!detectedType || (mediaType && detectedType !== mediaType)) {
            continue;
          }
          files.set(file.id, {
            id: file.id,
            name: file.name,
            mimeType: normalizedMimeType!,
            mediaType: detectedType,
            size: file.size ? Number(file.size) || null : null,
            folderPath,
            isPanorama: detectedType === 'image' && isPanorama,
          });
        }
        pageToken = response.data.nextPageToken ?? undefined;
      } while (pageToken);
    };

    try {
      for (const root of roots) {
        await scanFolder(root.id, root.path, root.isPanorama);
      }
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ServiceUnavailableException ||
        error instanceof BadGatewayException
      ) {
        throw error;
      }
      throw new BadGatewayException(
        'Không thể quét thư mục media Google Drive. Hãy kiểm tra OAuth và quyền truy cập các thư mục đã cấu hình.',
      );
    }

    const term = search.trim().toLocaleLowerCase('vi-VN');
    return [...files.values()]
      .filter(
        (file) =>
          !term ||
          file.name.toLocaleLowerCase('vi-VN').includes(term) ||
          file.folderPath.toLocaleLowerCase('vi-VN').includes(term),
      )
      .sort((left, right) =>
        `${left.folderPath}/${left.name}`.localeCompare(
          `${right.folderPath}/${right.name}`,
          'vi',
        ),
      );
  }

  async downloadMedia(
    fileId: string,
    range?: string,
    knownMediaInfo?: DriveMediaInfo,
  ): Promise<DriveMediaDownload> {
    if (!range) {
      const cached = await this.tryReadCachedImage(fileId);
      if (cached) return cached;
    }

    const mediaInfo = knownMediaInfo ?? (await this.getMediaInfo(fileId));

    if (
      this.diskCacheEnabled &&
      !range &&
      mediaInfo.mediaType === 'image' &&
      (mediaInfo.size === null || mediaInfo.size <= MAX_CACHED_IMAGE_BYTES)
    ) {
      let pending = this.inFlightImageCache.get(fileId);
      if (!pending) {
        pending = (async () => {
          const dir = this.imageCacheDirectory;
          await mkdir(dir, { recursive: true });
          const ext = this.extensionForImageMime(mediaInfo.mimeType);
          const finalPath = join(dir, `${this.cacheHashFor(fileId)}${ext}`);
          const tempPath = `${finalPath}.${randomUUID()}.tmp`;
          try {
            const response = await this.drive.files.get(
              { fileId, alt: 'media' },
              { responseType: 'stream' },
            );
            await pipeline(
              response.data as Readable,
              createWriteStream(tempPath),
            );
            await rename(tempPath, finalPath);
            const fileStat = await stat(finalPath);
            return {
              filePath: finalPath,
              mimeType: mediaInfo.mimeType,
              size: fileStat.size,
            };
          } catch {
            await unlink(tempPath).catch(() => {});
            return null;
          }
        })();
        this.inFlightImageCache.set(fileId, pending);
        pending.finally(() => {
          if (this.inFlightImageCache.get(fileId) === pending) {
            this.inFlightImageCache.delete(fileId);
          }
        });
      }

      const cachedResult = await pending;
      if (cachedResult && cachedResult.size > 0) {
        return {
          stream: createReadStream(cachedResult.filePath),
          mimeType: cachedResult.mimeType,
          size: cachedResult.size,
          statusCode: 200,
          contentRange: null,
          contentLength: cachedResult.size,
        };
      }
    }

    try {
      const response = await this.drive.files.get(
        { fileId, alt: 'media' },
        {
          responseType: 'stream',
          ...(range ? { headers: { Range: range } } : {}),
        },
      );
      const headers = response.headers as Record<string, unknown> | undefined;
      const contentRange =
        this.readHeader(headers, 'content-range') ??
        (response.status === 206
          ? this.contentRangeFromRequest(range, mediaInfo.size)
          : null);
      if (response.status === 206 && !contentRange) {
        throw new BadGatewayException(
          'Google Drive trả về phản hồi phát media không đầy đủ.',
        );
      }
      const contentLengthHeader = this.readHeader(headers, 'content-length');
      const contentLengthFromHeader = contentLengthHeader
        ? Number(contentLengthHeader)
        : null;
      const contentRangeMatch = contentRange?.match(
        /^bytes (\d+)-(\d+)\/\d+$/u,
      );
      const contentLengthFromRange = contentRangeMatch
        ? Number(contentRangeMatch[2]) - Number(contentRangeMatch[1]) + 1
        : null;
      return {
        stream: response.data as Readable,
        mimeType: mediaInfo.mimeType,
        size: mediaInfo.size,
        statusCode: response.status === 206 ? 206 : 200,
        contentRange,
        contentLength:
          contentLengthFromHeader !== null &&
          Number.isFinite(contentLengthFromHeader)
            ? contentLengthFromHeader
            : contentLengthFromRange,
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ServiceUnavailableException ||
        error instanceof BadGatewayException
      ) {
        throw error;
      }
      if (this.responseStatus(error) === 404) {
        throw new NotFoundException('Không tìm thấy tệp media.');
      }
      throw new BadGatewayException(
        'Không thể đọc tệp media từ Google Drive. Hãy kiểm tra cấu hình OAuth và quyền truy cập thư mục.',
      );
    }
  }

  private get drive(): drive_v3.Drive {
    if (!this.driveClient) {
      const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
      const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN;
      if (!clientId || !clientSecret || !refreshToken) {
        throw new ServiceUnavailableException(
          'Chưa đọc được cấu hình Google Drive từ du_lich/.env. Hãy kiểm tra các biến OAuth và khởi động lại ứng dụng.',
        );
      }
      const auth = new google.auth.OAuth2(clientId, clientSecret);
      auth.setCredentials({ refresh_token: refreshToken });
      this.driveClient = google.drive({ version: 'v3', auth });
    }
    return this.driveClient;
  }

  private get driveFolders(): Record<
    keyof typeof DEFAULT_DRIVE_FOLDERS,
    string
  > {
    return {
      root: process.env.GOOGLE_DRIVE_FOLDER_ID || DEFAULT_DRIVE_FOLDERS.root,
      images:
        process.env.GOOGLE_DRIVE_IMAGES_FOLDER_ID ||
        DEFAULT_DRIVE_FOLDERS.images,
      figures:
        process.env.GOOGLE_DRIVE_FIGURES_FOLDER_ID ||
        DEFAULT_DRIVE_FOLDERS.figures,
      images360:
        process.env.GOOGLE_DRIVE_IMAGES360_FOLDER_ID ||
        DEFAULT_DRIVE_FOLDERS.images360,
      video:
        process.env.GOOGLE_DRIVE_VIDEO_FOLDER_ID || DEFAULT_DRIVE_FOLDERS.video,
      audio:
        process.env.GOOGLE_DRIVE_AUDIO_FOLDER_ID || DEFAULT_DRIVE_FOLDERS.audio,
      artifacts:
        process.env.GOOGLE_DRIVE_ARTIFACTS_FOLDER_ID ||
        DEFAULT_DRIVE_FOLDERS.artifacts,
      amenities:
        process.env.GOOGLE_DRIVE_AMENITIES_FOLDER_ID ||
        DEFAULT_DRIVE_FOLDERS.amenities,
    };
  }

  private async getOrCreateLocationFolder(
    rootFolderId: string,
    locationFolder: string,
  ): Promise<string> {
    const folderName = locationFolder
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/[đ]/giu, 'd')
      .toLocaleLowerCase('en-US')
      .replace(/[^a-z0-9-]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .slice(0, 100);
    if (!folderName) return rootFolderId;

    const existing = await this.drive.files.list({
      q: `'${rootFolderId}' in parents and name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      pageSize: 1,
      fields: 'files(id)',
    });
    const existingId = existing.data.files?.[0]?.id;
    if (existingId) return existingId;

    const created = await this.drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [rootFolderId],
      },
      fields: 'id',
    });
    if (!created.data.id) {
      throw new BadGatewayException(
        'Google Drive không trả về mã thư mục địa điểm.',
      );
    }
    return created.data.id;
  }

  private async isManagedDriveParent(
    parentIds: string[],
    rootFolderIds: string[],
  ): Promise<boolean> {
    const rootIds = new Set(rootFolderIds);
    const visited = new Set<string>();
    const pending = [...parentIds];
    while (pending.length) {
      const parentId = pending.pop();
      if (!parentId) continue;
      if (rootIds.has(parentId)) return true;
      if (visited.has(parentId)) continue;
      visited.add(parentId);

      const parent = await this.drive.files.get({
        fileId: parentId,
        fields: 'mimeType,parents',
      });
      if (parent.data.mimeType === 'application/vnd.google-apps.folder') {
        pending.push(...(parent.data.parents ?? []));
      }
    }
    return false;
  }

  private mimeTypeForUpload(
    file: UploadedMediaFile,
    mediaType: DriveMediaInfo['mediaType'],
    extension: string,
  ): string {
    if (mediaType === 'audio' && extension === '.m4a') {
      return 'audio/mp4';
    }
    const mimeType = file.mimetype.toLowerCase();
    if (mimeType.startsWith(`${mediaType}/`)) return mimeType;

    const mimeTypes: Record<string, string> = {
      '.avif': 'image/avif',
      '.bmp': 'image/bmp',
      '.gif': 'image/gif',
      '.jpeg': 'image/jpeg',
      '.jpg': 'image/jpeg',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.webp': 'image/webp',
      '.aac': 'audio/aac',
      '.flac': 'audio/flac',
      '.m4a': 'audio/mp4',
      '.mp3': 'audio/mpeg',
      '.oga': 'audio/ogg',
      '.ogg': 'audio/ogg',
      '.opus': 'audio/opus',
      '.wav': 'audio/wav',
      '.wma': 'audio/x-ms-wma',
      '.avi': 'video/x-msvideo',
      '.m4v': 'video/x-m4v',
      '.mkv': 'video/x-matroska',
      '.mov': 'video/quicktime',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
    };
    const extensionMimeType = mimeTypes[extension];
    if (extensionMimeType?.startsWith(`${mediaType}/`)) {
      return extensionMimeType;
    }
    throw new BadRequestException('Định dạng media không được hỗ trợ.');
  }

  private readHeader(headers: unknown, name: string): string | null {
    if (typeof headers !== 'object' || headers === null) return null;
    if ('get' in headers && typeof headers.get === 'function') {
      const value = headers.get(name);
      if (typeof value === 'string') return value;
    }
    const header = Object.entries(headers).find(
      ([key]) => key.toLocaleLowerCase('en-US') === name,
    )?.[1];
    return typeof header === 'string' ? header : null;
  }

  private contentRangeFromRequest(
    range: string | undefined,
    totalSize: number | null,
  ): string | null {
    if (!range || totalSize === null || totalSize < 1) return null;
    const match = /^bytes=(\d*)-(\d*)$/iu.exec(range.trim());
    if (!match || (!match[1] && !match[2])) return null;

    let start: number;
    let end: number;
    if (!match[1]) {
      const suffixLength = Number(match[2]);
      if (!Number.isSafeInteger(suffixLength) || suffixLength < 1) return null;
      start = Math.max(totalSize - suffixLength, 0);
      end = totalSize - 1;
    } else {
      start = Number(match[1]);
      end = match[2] ? Number(match[2]) : totalSize - 1;
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        start >= totalSize ||
        end < start
      ) {
        return null;
      }
      end = Math.min(end, totalSize - 1);
    }
    return `bytes ${start}-${end}/${totalSize}`;
  }

  private safeFileName(value: string): string {
    return (
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/gu, '')
        .replace(/[đ]/giu, 'd')
        .toLocaleLowerCase('en-US')
        .replace(/[^a-z0-9-]+/gu, '-')
        .replace(/^-+|-+$/gu, '')
        .slice(0, 100) || 'media'
    );
  }

  private mediaTypeFromMimeType(
    mimeType: string | null | undefined,
  ): DriveMediaInfo['mediaType'] | null {
    const type = mimeType?.split('/')[0];
    return type === 'image' || type === 'audio' || type === 'video'
      ? type
      : null;
  }

  private responseStatus(error: unknown): number | undefined {
    if (
      typeof error !== 'object' ||
      error === null ||
      !('response' in error) ||
      typeof error.response !== 'object' ||
      error.response === null ||
      !('status' in error.response)
    ) {
      return undefined;
    }
    const status = Number(error.response.status);
    return Number.isInteger(status) ? status : undefined;
  }
}
