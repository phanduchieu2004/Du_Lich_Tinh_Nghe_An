import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import {
  copyFile,
  mkdir,
  rename,
  stat,
  unlink,
} from 'node:fs/promises';
import {
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { Readable } from 'node:stream';
import type { DriveMediaDownload } from './google-drive-storage.service.js';
import type { UploadedMediaFile } from './media-upload.service.js';
import {
  localMediaByteRange,
  localMediaImageDirectory,
  localMediaRootDirectory,
  resolveLocalMedia360Image,
} from './local-media-image.js';

export type LocalMediaType = 'image' | 'audio' | 'video';

const MIME_EXTENSIONS: Record<string, string> = {
  'audio/aac': '.aac',
  'audio/flac': '.flac',
  'audio/mp4': '.m4a',
  'audio/mpeg': '.mp3',
  'audio/ogg': '.ogg',
  'audio/opus': '.opus',
  'audio/wav': '.wav',
  'audio/x-ms-wma': '.wma',
  'image/avif': '.avif',
  'image/bmp': '.bmp',
  'image/gif': '.gif',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/svg+xml': '.svg',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'video/webm': '.webm',
  'video/x-m4v': '.m4v',
  'video/x-matroska': '.mkv',
  'video/x-msvideo': '.avi',
};

const MIME_TYPES_BY_EXTENSION = Object.fromEntries(
  [
    ...Object.entries(MIME_EXTENSIONS).map(([mimeType, extension]) => [
      extension,
      mimeType,
    ]),
    ['.jpeg', 'image/jpeg'],
    ['.oga', 'audio/ogg'],
  ],
) as Record<string, string>;

const MEDIA_DIRECTORY: Record<LocalMediaType, string> = {
  image: 'images',
  audio: 'audio',
  video: 'video',
};

const MEDIA_URL_PREFIX: Record<LocalMediaType, string> = {
  image: '/media-files/',
  audio: '/media-files/audio/',
  video: '/media-files/video/',
};

@Injectable()
export class LocalMediaStorageService {
  private readonly rootDirectory: string;
  private readonly imageDirectory: string;

  constructor(private readonly configService: ConfigService) {
    this.rootDirectory = localMediaRootDirectory(
      this.configService.get<string>('MEDIA_STORAGE_DIRECTORY'),
    );
    this.imageDirectory = localMediaImageDirectory(
      this.configService.get<string>('MEDIA_IMAGE_DIRECTORY') ||
        join(this.rootDirectory, 'images'),
    );
  }

  driveLocalUrl(
    fileId: string,
    mediaType: LocalMediaType,
    mimeType: string,
  ): string {
    const extension = this.extensionForMimeType(mimeType, mediaType);
    const fileName = `${createHash('sha256').update(fileId).digest('hex').slice(0, 24)}${extension}`;
    return this.mediaUrl(mediaType, fileName);
  }

  async archiveUploadedFile(
    file: UploadedMediaFile,
    mediaType: LocalMediaType,
    fileId: string,
  ): Promise<string> {
    const mimeType = file.mimetype.toLowerCase();
    const extension =
      MIME_EXTENSIONS[mimeType] ??
      extname(file.originalname).toLowerCase();
    if (
      !extension ||
      !/^\.[a-z0-9]{1,10}$/u.test(extension) ||
      !this.extensionMatchesMediaType(extension, mediaType)
    ) {
      throw new BadGatewayException(
        'Không xác định được định dạng để lưu bản media cục bộ.',
      );
    }

    const fileName = `${createHash('sha256').update(fileId).digest('hex').slice(0, 24)}${extension}`;
    const destination = this.destinationPath(mediaType, fileName);
    await this.copyFileAtomically(file.path, destination);
    return this.mediaUrl(mediaType, fileName);
  }

  async archiveDriveStream(
    fileId: string,
    mediaType: LocalMediaType,
    mimeType: string,
    stream: Readable,
  ): Promise<string> {
    let extension: string;
    try {
      extension = this.extensionForMimeType(mimeType, mediaType);
    } catch (error) {
      stream.destroy();
      throw error;
    }
    const fileName = `${createHash('sha256').update(fileId).digest('hex').slice(0, 24)}${extension}`;
    const destination = this.destinationPath(mediaType, fileName);
    if (await this.isFile(destination)) {
      stream.destroy();
      return this.mediaUrl(mediaType, fileName);
    }

    await this.writeStreamAtomically(stream, destination);
    return this.mediaUrl(mediaType, fileName);
  }

  async localDownload(
    value: string | null | undefined,
    mediaType: LocalMediaType,
    range?: string,
  ): Promise<DriveMediaDownload | null> {
    if (!value) return null;
    for (const filePath of this.resolveLocalPaths(value, mediaType)) {
      let fileInfo;
      try {
        fileInfo = await stat(filePath);
      } catch (error) {
        if (this.hasErrorCode(error, 'ENOENT')) continue;
        throw error;
      }
      if (!fileInfo.isFile()) continue;

      const mimeType = this.mimeTypeForPath(filePath, mediaType);
      const byteRange = localMediaByteRange(range, fileInfo.size);
      return {
        stream: createReadStream(
          filePath,
          byteRange
            ? { start: byteRange.start, end: byteRange.end }
            : undefined,
        ),
        mimeType,
        size: fileInfo.size,
        statusCode: byteRange ? 206 : 200,
        contentRange: byteRange
          ? `bytes ${byteRange.start}-${byteRange.end}/${fileInfo.size}`
          : null,
        contentLength: byteRange
          ? byteRange.end - byteRange.start + 1
          : fileInfo.size,
      };
    }
    return null;
  }

  async hasLocalFile(value: string, mediaType: LocalMediaType): Promise<boolean> {
    for (const filePath of this.resolveLocalPaths(value, mediaType)) {
      if (await this.isFile(filePath)) return true;
    }
    return false;
  }

  private async copyFileAtomically(
    source: string,
    destination: string,
  ): Promise<void> {
    await mkdir(dirname(destination), { recursive: true });
    const temporaryPath = `${destination}.${randomUUID()}.tmp`;
    try {
      await copyFile(source, temporaryPath);
      await rename(temporaryPath, destination);
    } catch (error) {
      await unlink(temporaryPath).catch((cleanupError: unknown) => {
        if (!this.hasErrorCode(cleanupError, 'ENOENT')) throw cleanupError;
      });
      if (await this.isFile(destination)) return;
      throw error;
    }
  }

  private async writeStreamAtomically(
    stream: Readable,
    destination: string,
  ): Promise<void> {
    await mkdir(dirname(destination), { recursive: true });
    const temporaryPath = `${destination}.${randomUUID()}.tmp`;
    try {
      await pipeline(stream, createWriteStream(temporaryPath, { flags: 'wx' }));
      await rename(temporaryPath, destination);
    } catch (error) {
      stream.destroy();
      await unlink(temporaryPath).catch((cleanupError: unknown) => {
        if (!this.hasErrorCode(cleanupError, 'ENOENT')) throw cleanupError;
      });
      if (await this.isFile(destination)) return;
      throw error;
    }
  }

  private resolveLocalPath(
    value: string,
    mediaType: LocalMediaType,
  ): string | null {
    const prefix = MEDIA_URL_PREFIX[mediaType];
    if (
      !value.startsWith(prefix) ||
      value.includes('\\') ||
      value.includes('?') ||
      value.includes('#')
    ) {
      return null;
    }

    let segments: string[];
    try {
      segments = value
        .slice(prefix.length)
        .split('/')
        .map((segment) => decodeURIComponent(segment));
    } catch {
      return null;
    }
    if (
      segments.length === 0 ||
      segments.some(
        (segment) =>
          !segment ||
          segment === '.' ||
          segment === '..' ||
          segment.includes('/') ||
          segment.includes('\\') ||
          segment.includes('\0'),
      )
    ) {
      return null;
    }

    const root =
      mediaType === 'image'
        ? this.imageDirectory
        : join(this.rootDirectory, MEDIA_DIRECTORY[mediaType]);
    const filePath = resolve(root, ...segments);
    const relativePath = relative(root, filePath);
    if (
      !relativePath ||
      relativePath === '..' ||
      relativePath.startsWith(`..${sep}`) ||
      isAbsolute(relativePath) ||
      !this.mimeTypeForPathOrNull(filePath, mediaType)
    ) {
      return null;
    }
    return filePath;
  }

  private resolveLocalPaths(
    value: string,
    mediaType: LocalMediaType,
  ): string[] {
    if (mediaType !== 'image' || !value.startsWith('/media-files/images360/')) {
      const filePath = this.resolveLocalPath(value, mediaType);
      return filePath ? [filePath] : [];
    }

    return [
      join(process.cwd(), 'images360'),
      join(process.cwd(), 'database', 'images360'),
    ]
      .map((directory) => resolveLocalMedia360Image(value, directory)?.path)
      .filter((filePath): filePath is string => Boolean(filePath));
  }

  private destinationPath(
    mediaType: LocalMediaType,
    fileName: string,
  ): string {
    const directory =
      mediaType === 'image'
        ? this.imageDirectory
        : join(this.rootDirectory, MEDIA_DIRECTORY[mediaType]);
    return join(directory, fileName);
  }

  private mediaUrl(mediaType: LocalMediaType, fileName: string): string {
    return `${MEDIA_URL_PREFIX[mediaType]}${encodeURIComponent(fileName)}`;
  }

  private mimeTypeForPath(filePath: string, mediaType: LocalMediaType): string {
    const mimeType = this.mimeTypeForPathOrNull(filePath, mediaType);
    if (!mimeType) {
      throw new BadGatewayException(
        'Định dạng media cục bộ không khớp với loại tệp.',
      );
    }
    return mimeType;
  }

  private mimeTypeForPathOrNull(
    filePath: string,
    mediaType: LocalMediaType,
  ): string | null {
    const extension = extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES_BY_EXTENSION[extension];
    if (!mimeType?.startsWith(`${mediaType}/`)) return null;
    return mimeType;
  }

  private extensionForMimeType(
    mimeType: string,
    mediaType: LocalMediaType,
  ): string {
    const normalizedMimeType = mimeType.toLowerCase();
    if (!normalizedMimeType.startsWith(`${mediaType}/`)) {
      throw new BadGatewayException(
        'Loại tệp Google Drive không khớp với loại media.',
      );
    }
    const extension = MIME_EXTENSIONS[normalizedMimeType];
    if (!extension) {
      throw new BadGatewayException(
        `Chưa hỗ trợ lưu media cục bộ với MIME ${normalizedMimeType}.`,
      );
    }
    return extension;
  }

  private extensionMatchesMediaType(
    extension: string,
    mediaType: LocalMediaType,
  ): boolean {
    return MIME_TYPES_BY_EXTENSION[extension]?.startsWith(`${mediaType}/`) ?? false;
  }

  private async isFile(path: string): Promise<boolean> {
    try {
      return (await stat(path)).isFile();
    } catch (error) {
      if (this.hasErrorCode(error, 'ENOENT')) return false;
      throw error;
    }
  }

  private hasErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}
