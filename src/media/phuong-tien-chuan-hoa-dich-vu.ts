import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { stat, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { GoogleDriveStorageService } from './google-o-dia-luu-tru-dich-vu.js';
import { googleDriveFileId } from './google-o-dia-tep-dia-chi.js';
import { MediaService } from './phuong-tien-dich-vu.js';
import type { UploadedMediaFile } from './phuong-tien-tai-len-dich-vu.js';
import { MediaTranscodeService } from './phuong-tien-chuyen-ma-dich-vu.js';

type TranscodableMediaType = 'audio' | 'video';

const TARGET_TYPES_BY_OBJECT_TYPE = {
  thuc_the_diem_den: 'destination',
  hien_vat: 'artifact',
  vhttdl_le_hoi: 'festival',
  vhttdl_su_kien_van_hoa: 'cultural-event',
} as const;

@Injectable()
export class MediaNormalizationService {
  constructor(
    private readonly mediaService: MediaService,
    private readonly googleDriveStorage: GoogleDriveStorageService,
    private readonly mediaTranscodeService: MediaTranscodeService,
  ) {}

  async normalize(id: string) {
    const row = await this.mediaService.getRow(id);
    if (row.loai_media !== 'audio' && row.loai_media !== 'video') {
      throw new BadRequestException(
        'Chỉ có thể chuẩn hóa tệp âm thanh hoặc video.',
      );
    }

    const mediaType: TranscodableMediaType = row.loai_media;
    if (typeof row.duong_dan_file !== 'string') {
      throw new BadRequestException('Bản ghi chưa có đường dẫn media.');
    }
    const fileId = googleDriveFileId(row.duong_dan_file);
    if (!fileId) {
      throw new BadRequestException(
        'Chỉ có thể chuẩn hóa media đang lưu trên Google Drive.',
      );
    }

    const sourceInfo = await this.googleDriveStorage.getMediaInfo(fileId);
    if (sourceInfo.mediaType !== mediaType) {
      throw new BadRequestException(
        `Loại tệp trên Drive không khớp với bản ghi (${sourceInfo.mediaType}).`,
      );
    }

    const targetType = Object.entries(TARGET_TYPES_BY_OBJECT_TYPE).find(
      ([objectType]) => objectType === row.doi_tuong_loai,
    )?.[1];
    if (!targetType || row.ma_thuc_the === undefined) {
      throw new BadRequestException(
        'Không xác định được địa điểm cần lưu media đã chuyển đổi.',
      );
    }
    const locationFolder = await this.mediaService.getUploadFolder(
      targetType,
      row.ma_thuc_the,
    );
    const sourceExtension =
      extname(sourceInfo.mimeType.replace('/', '.')).toLowerCase() || '.media';
    const sourcePath = join(
      tmpdir(),
      `media-source-${randomUUID()}${sourceExtension}`,
    );
    const temporaryPaths = new Set([sourcePath]);
    let updatedRow: Record<string, unknown> | undefined;
    let operationError: unknown;

    try {
      const source = await this.googleDriveStorage.downloadMedia(fileId);
      await pipeline(source.stream, createWriteStream(sourcePath));
      const sourceStats = await stat(sourcePath);
      if (!sourceStats.isFile() || sourceStats.size < 1) {
        throw new BadRequestException('Tệp tải từ Drive đang trống.');
      }

      const title =
        typeof row.tieu_de === 'string' && row.tieu_de.trim()
          ? row.tieu_de.trim()
          : `media-${id}`;
      const uploadedFile: UploadedMediaFile = {
        path: sourcePath,
        size: sourceStats.size,
        mimetype: sourceInfo.mimeType,
        originalname: `media-${id}${sourceExtension}`,
      };
      const normalizedFile = await this.mediaTranscodeService.transcode(
        uploadedFile,
        mediaType,
      );
      temporaryPaths.add(normalizedFile.path);
      const uploaded = await this.googleDriveStorage.uploadMedia(
        normalizedFile,
        mediaType,
        locationFolder,
        title,
      );
      updatedRow = await this.mediaService.replaceDriveMediaFile(
        id,
        uploaded.secureUrl,
        mediaType,
      );
    } catch (error) {
      operationError = error;
    }

    const cleanupErrors: unknown[] = [];
    for (const path of temporaryPaths) {
      try {
        await this.removeTemporaryFile(path);
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
    if (cleanupErrors.length) {
      throw new AggregateError(
        operationError
          ? [operationError, ...cleanupErrors]
          : cleanupErrors,
        operationError
          ? 'Chuẩn hóa media thất bại và không thể dọn tệp tạm.'
          : 'Media đã xử lý nhưng không thể dọn tệp tạm.',
      );
    }
    if (operationError) throw operationError;
    return updatedRow;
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
