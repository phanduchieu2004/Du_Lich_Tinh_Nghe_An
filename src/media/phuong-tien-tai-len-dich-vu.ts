import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import {
  GoogleDriveStorageService,
  type DriveMediaFolder,
  type DriveMediaUpload,
} from './google-o-dia-luu-tru-dich-vu.js';
import { googleDriveFileId } from './google-o-dia-tep-dia-chi.js';
import { LocalMediaStorageService } from './noi-bo-phuong-tien-luu-tru-dich-vu.js';
import { MediaTranscodeService } from './phuong-tien-chuyen-ma-dich-vu.js';

export interface UploadedMediaFile {
  path: string;
  size: number;
  mimetype: string;
  originalname: string;
}

export type MediaUploadResult = DriveMediaUpload & { localUrl: string | null };
export type MediaStorageProvider = 'drive' | 'local';

@Injectable()
export class MediaUploadService {
  constructor(
    private readonly googleDriveStorage: GoogleDriveStorageService,
    private readonly mediaTranscodeService: MediaTranscodeService,
    private readonly localMediaStorage: LocalMediaStorageService,
  ) {}

  async upload(
    file: UploadedMediaFile | undefined,
    locationFolder: string | null = null,
    publicName: string | null = null,
    driveFolder: DriveMediaFolder | null = null,
    storageProvider: MediaStorageProvider = 'drive',
  ): Promise<MediaUploadResult> {
    if (!file?.path) {
      throw new BadRequestException('Hãy chọn một tệp để tải lên.');
    }

    let result: MediaUploadResult | undefined;
    let uploadError: unknown;
    const temporaryPaths = new Set([file.path]);
    try {
      if (!Number.isSafeInteger(file.size) || file.size < 1) {
        throw new BadRequestException(
          'Tệp tải lên đang trống hoặc không hợp lệ.',
        );
      }

      const mediaType = this.getMediaType(file);
      if (!mediaType) {
        throw new BadRequestException(
          'Chỉ chấp nhận tệp hình ảnh, âm thanh hoặc video.',
        );
      }
      if (driveFolder && mediaType !== 'image') {
        throw new BadRequestException(
          'Chỉ ảnh mới có thể lưu vào thư mục ảnh chuyên biệt.',
        );
      }
      const uploadFile =
        mediaType === 'image'
          ? file
          : await this.mediaTranscodeService.transcode(file, mediaType);
      temporaryPaths.add(uploadFile.path);
      if (storageProvider === 'local') {
        if (mediaType === 'image') {
          throw new BadRequestException(
            'Ảnh phải được tải lên Google Drive; lưu ảnh cục bộ đã bị tắt.',
          );
        }
        const localUrl = await this.localMediaStorage.archiveUploadedFile(
          uploadFile,
          mediaType,
          randomUUID(),
        );
        result = {
          secureUrl: localUrl,
          localUrl,
          resourceType: mediaType,
          format: extname(uploadFile.originalname).replace(/^\./u, '') || null,
          bytes: uploadFile.size,
        };
      } else {
        const driveResult = await this.googleDriveStorage.uploadMedia(
          uploadFile,
          mediaType,
          locationFolder,
          publicName,
          driveFolder,
        );
        const fileId = googleDriveFileId(driveResult.secureUrl);
        if (!fileId) {
          throw new BadGatewayException(
            'Google Drive đã tải tệp lên nhưng không trả về mã để lưu bản cục bộ.',
          );
        }
        try {
          const localUrl =
            mediaType === 'image'
              ? null
              : await this.localMediaStorage.archiveUploadedFile(
                  uploadFile,
                  mediaType,
                  fileId,
                );
          result = { ...driveResult, localUrl };
        } catch (error) {
          throw new BadGatewayException(
            `Tệp đã tải lên Google Drive (${driveResult.secureUrl}) nhưng không thể lưu bản sao cục bộ.`,
            { cause: error },
          );
        }
      }
    } catch (error) {
      uploadError = error;
    }

    const cleanupErrors: unknown[] = [];
    for (const path of temporaryPaths) {
      try {
        await this.removeTemporaryFile(path);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
    }
    if (cleanupErrors.length) {
      const errors = uploadError
        ? [uploadError, ...cleanupErrors]
        : cleanupErrors;
      const message = uploadError
        ? 'Tải media thất bại và không thể dọn tệp tạm.'
        : result
          ? `Tệp đã tải lên tại ${result.secureUrl}, nhưng không thể dọn tệp tạm.`
          : 'Không thể dọn tệp media tạm.';
      throw new AggregateError(errors, message);
    }

    if (uploadError) throw uploadError;
    if (!result?.secureUrl) {
      throw new BadGatewayException(
        'Google Drive không trả về đường dẫn bảo mật của tệp.',
      );
    }
    return result;
  }

  private getMediaType(
    file: UploadedMediaFile,
  ): DriveMediaUpload['resourceType'] | null {
    const extension = extname(file.originalname)
      .replace(/^\./u, '')
      .toLocaleLowerCase('en-US');
    if (
      ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac', 'wma'].includes(
        extension,
      )
    ) {
      return 'audio';
    }

    const mimeType = file.mimetype.split('/')[0]!.toLocaleLowerCase('en-US');
    if (mimeType === 'image' || mimeType === 'audio' || mimeType === 'video') {
      return mimeType;
    }

    if (
      file.mimetype.toLocaleLowerCase('en-US') === 'application/octet-stream'
    ) {
      if (['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v'].includes(extension)) {
        return 'video';
      }
      if (
        ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'avif'].includes(
          extension,
        )
      ) {
        return 'image';
      }
    }
    return null;
  }

  private async removeTemporaryFile(path: string): Promise<void> {
    try {
      await unlink(path);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }
}
