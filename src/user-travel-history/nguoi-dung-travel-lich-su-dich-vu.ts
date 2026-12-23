import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { Pool } from 'pg';
import {
  MAX_TRAVEL_PHOTO_BYTES,
  MAX_TRAVEL_PHOTOS_PER_VISIT,
  type UploadedFile,
} from './nguoi-dung-travel-lich-su-kieu.js';
import { localMediaRootDirectory } from '../media/noi-bo-phuong-tien-tien-ich.js';

const IMAGE_TYPES = {
  'image/jpeg': {
    extension: '.jpg',
    matches: (buffer: Buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  'image/png': {
    extension: '.png',
    matches: (buffer: Buffer) =>
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  'image/webp': {
    extension: '.webp',
    matches: (buffer: Buffer) =>
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP',
  },
} as const;

interface TravelVisitRow {
  visit_id: string;
  destination_source: string;
  destination_id: string;
  destination_name: string;
  latitude: number | string | null;
  longitude: number | string | null;
  visit_order: number | string;
  visited_at: Date | string;
}

interface TravelPhotoRow {
  photo_id: string;
  visit_id: string;
  mime_type: string;
  byte_size: number | string;
  uploaded_at: Date | string;
}

interface StoredPhotoRow extends TravelPhotoRow {
  storage_key: string;
}

export interface TravelVisitInput {
  source: string;
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
}

export interface TravelPhotoFile extends UploadedFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@Injectable()
export class UserTravelHistoryService implements OnModuleDestroy {
  private readonly logger = new Logger(UserTravelHistoryService.name);
  private readonly photoDirectory: string;
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {
    this.photoDirectory = resolve(
      localMediaRootDirectory(
        this.configService.get<string>('MEDIA_STORAGE_DIRECTORY'),
      ),
      'travel-history',
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async getHistory(userId: string): Promise<
    Array<{
      id: string;
      source: string;
      destinationId: string;
      destinationName: string;
      latitude: number | null;
      longitude: number | null;
      visitOrder: number;
      visitedAt: string;
      photos: Array<{
        id: string;
        mimeType: string;
        size: number;
        uploadedAt: string;
        url: string;
      }>;
    }>
  > {
    const visitResult = await this.getPool().query<TravelVisitRow>(
      `SELECT
         ma_luot_tham_quan::text AS visit_id,
         nguon_diem_den AS destination_source,
         ma_diem_den AS destination_id,
         ten_diem_den AS destination_name,
         vi_do AS latitude,
         kinh_do AS longitude,
         thu_tu_tham_quan AS visit_order,
         thoi_gian_tham_quan AS visited_at
       FROM public.luot_tham_quan
       WHERE nguoi_dung_id = $1
       ORDER BY thu_tu_tham_quan ASC, thoi_gian_tham_quan ASC, ma_luot_tham_quan ASC`,
      [userId],
    );
    if (visitResult.rows.length === 0) return [];

    const visitIds = visitResult.rows.map((visit) => visit.visit_id);
    const photoResult = await this.getPool().query<TravelPhotoRow>(
      `SELECT
         ma_anh::text AS photo_id,
         ma_luot_tham_quan::text AS visit_id,
         loai_mime AS mime_type,
         kich_thuoc_byte AS byte_size,
         thoi_gian_tai_len AS uploaded_at
       FROM public.anh_luot_tham_quan
       WHERE ma_luot_tham_quan = ANY($1::bigint[])
       ORDER BY thoi_gian_tai_len ASC, ma_anh ASC`,
      [visitIds],
    );
    const photosByVisit = new Map<string, TravelPhotoRow[]>();
    for (const photo of photoResult.rows) {
      const photos = photosByVisit.get(photo.visit_id) ?? [];
      photos.push(photo);
      photosByVisit.set(photo.visit_id, photos);
    }

    return visitResult.rows.map((visit) => ({
      id: visit.visit_id,
      source: visit.destination_source,
      destinationId: visit.destination_id,
      destinationName: visit.destination_name,
      latitude: visit.latitude === null ? null : Number(visit.latitude),
      longitude: visit.longitude === null ? null : Number(visit.longitude),
      visitOrder: Number(visit.visit_order),
      visitedAt: new Date(visit.visited_at).toISOString(),
      photos: (photosByVisit.get(visit.visit_id) ?? []).map((photo) => ({
        id: photo.photo_id,
        mimeType: photo.mime_type,
        size: Number(photo.byte_size),
        uploadedAt: new Date(photo.uploaded_at).toISOString(),
        url: `/api/user/travel-history/${visit.visit_id}/photos/${photo.photo_id}`,
      })),
    }));
  }

  async getVisitedDestinations(
    userId: string,
  ): Promise<Array<{ source: string; id: string }>> {
    const result = await this.getPool().query<{
      destination_source: string;
      destination_id: string;
    }>(
      `SELECT
         nguon_diem_den AS destination_source,
         ma_diem_den AS destination_id
       FROM public.luot_tham_quan
       WHERE nguoi_dung_id = $1`,
      [userId],
    );
    return result.rows.map((row) => ({
      source: row.destination_source,
      id: row.destination_id,
    }));
  }

  async markVisited(
    userId: string,
    destination: TravelVisitInput,
  ): Promise<{ visit: TravelVisitRow; created: boolean }> {
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      const userLock = await client.query(
        'SELECT id FROM public.users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      if (userLock.rows.length === 0) {
        throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
      }
      const inserted = await client.query<TravelVisitRow>(
        `INSERT INTO public.luot_tham_quan (
           nguoi_dung_id,
           nguon_diem_den,
           ma_diem_den,
           ten_diem_den,
           vi_do,
           kinh_do,
           thu_tu_tham_quan
         )
         SELECT
           $1,
           $2,
           $3,
           $4,
           $5,
           $6,
           COALESCE(MAX(thu_tu_tham_quan), 0) + 1
         FROM public.luot_tham_quan
         WHERE nguoi_dung_id = $1
         RETURNING
           ma_luot_tham_quan::text AS visit_id,
           nguon_diem_den AS destination_source,
           ma_diem_den AS destination_id,
           ten_diem_den AS destination_name,
           vi_do AS latitude,
           kinh_do AS longitude,
           thu_tu_tham_quan AS visit_order,
           thoi_gian_tham_quan AS visited_at`,
        [
          userId,
          destination.source,
          destination.id,
          destination.name,
          destination.latitude,
          destination.longitude,
        ],
      );
      const visit = inserted.rows[0];
      if (!visit) {
        throw new BadRequestException('Không thể ghi nhận điểm tham quan.');
      }
      await client.query('COMMIT');
      transactionStarted = false;
      return { visit, created: true };
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          this.logger.error(
            'Không thể hoàn tác giao dịch ghi nhận điểm tham quan.',
            rollbackError instanceof Error
              ? rollbackError.stack
              : String(rollbackError),
          );
        }
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async addPhoto(
    userId: string,
    visitId: string,
    file: TravelPhotoFile,
  ): Promise<{
    id: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
    url: string;
  }> {
    const imageType =
      IMAGE_TYPES[file.mimetype.toLowerCase() as keyof typeof IMAGE_TYPES];
    if (
      !Buffer.isBuffer(file.buffer) ||
      file.buffer.length === 0 ||
      file.buffer.length > MAX_TRAVEL_PHOTO_BYTES ||
      !imageType ||
      !imageType.matches(file.buffer)
    ) {
      throw new BadRequestException(
        'Ảnh không hợp lệ. Chỉ nhận JPEG, PNG hoặc WebP, tối đa 10 MB.',
      );
    }

    const storageKey = `${randomUUID()}${imageType.extension}`;
    const userDirectory = createHash('sha256')
      .update(String(userId))
      .digest('hex');
    const visitDirectory = resolve(this.photoDirectory, userDirectory, visitId);
    const filePath = resolve(visitDirectory, storageKey);
    if (!filePath.startsWith(`${this.photoDirectory}${sep}`)) {
      throw new BadRequestException('Đường dẫn lưu ảnh không hợp lệ.');
    }

    const client = await this.getPool().connect();
    let transactionStarted = false;
    let fileWritten = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      const ownedVisit = await client.query(
        `SELECT ma_luot_tham_quan
         FROM public.luot_tham_quan
         WHERE ma_luot_tham_quan = $1
           AND nguoi_dung_id = $2
         FOR UPDATE`,
        [visitId, userId],
      );
      if (ownedVisit.rows.length === 0) {
        throw new NotFoundException('Không tìm thấy lịch sử tham quan.');
      }
      const countResult = await client.query<{ photo_count: number }>(
        `SELECT COUNT(*)::integer AS photo_count
         FROM public.anh_luot_tham_quan
         WHERE ma_luot_tham_quan = $1`,
        [visitId],
      );
      if (countResult.rows[0]!.photo_count >= MAX_TRAVEL_PHOTOS_PER_VISIT) {
        throw new BadRequestException(
          `Mỗi điểm tham quan chỉ lưu tối đa ${MAX_TRAVEL_PHOTOS_PER_VISIT} ảnh.`,
        );
      }

      await mkdir(visitDirectory, { recursive: true });
      await writeFile(filePath, file.buffer, { flag: 'wx', mode: 0o600 });
      fileWritten = true;
      const result = await client.query<TravelPhotoRow>(
        `INSERT INTO public.anh_luot_tham_quan
           (ma_luot_tham_quan, khoa_luu_tru, loai_mime, kich_thuoc_byte)
         VALUES ($1, $2, $3, $4)
         RETURNING
           ma_anh::text AS photo_id,
           ma_luot_tham_quan::text AS visit_id,
           loai_mime AS mime_type,
           kich_thuoc_byte AS byte_size,
           thoi_gian_tai_len AS uploaded_at`,
        [visitId, storageKey, file.mimetype.toLowerCase(), file.buffer.length],
      );
      await client.query('COMMIT');
      transactionStarted = false;
      const photo = result.rows[0]!;
      return {
        id: photo.photo_id,
        mimeType: photo.mime_type,
        size: Number(photo.byte_size),
        uploadedAt: new Date(photo.uploaded_at).toISOString(),
        url: `/api/user/travel-history/${visitId}/photos/${photo.photo_id}`,
      };
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          this.logger.error(
            'Không thể hoàn tác giao dịch tải ảnh lịch sử tham quan.',
            rollbackError instanceof Error
              ? rollbackError.stack
              : String(rollbackError),
          );
        }
      }
      if (fileWritten) {
        try {
          await unlink(filePath);
        } catch (cleanupError) {
          this.logger.error(
            'Không thể xóa tệp ảnh chưa được lưu vào cơ sở dữ liệu.',
            cleanupError instanceof Error
              ? cleanupError.stack
              : String(cleanupError),
          );
        }
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async readPhoto(
    userId: string,
    visitId: string,
    photoId: string,
  ): Promise<{ mimeType: string; data: Buffer }> {
    const result = await this.getPool().query<StoredPhotoRow>(
      `SELECT
         photo.ma_anh::text AS photo_id,
         photo.ma_luot_tham_quan::text AS visit_id,
         photo.khoa_luu_tru AS storage_key,
         photo.loai_mime AS mime_type,
         photo.kich_thuoc_byte AS byte_size,
         photo.thoi_gian_tai_len AS uploaded_at
       FROM public.anh_luot_tham_quan AS photo
       JOIN public.luot_tham_quan AS visit
         ON visit.ma_luot_tham_quan = photo.ma_luot_tham_quan
       WHERE visit.ma_luot_tham_quan = $1
         AND visit.nguoi_dung_id = $2
         AND photo.ma_anh = $3`,
      [visitId, userId, photoId],
    );
    const photo = result.rows[0];
    if (!photo) {
      throw new NotFoundException('Không tìm thấy ảnh tham quan.');
    }
    if (!/^[\da-f-]{36}\.(?:jpg|png|webp)$/iu.test(photo.storage_key)) {
      throw new NotFoundException('Không tìm thấy ảnh tham quan.');
    }

    const userDirectory = createHash('sha256')
      .update(String(userId))
      .digest('hex');
    const filePath = resolve(
      this.photoDirectory,
      userDirectory,
      visitId,
      photo.storage_key,
    );
    if (!filePath.startsWith(`${this.photoDirectory}${sep}`)) {
      throw new NotFoundException('Không tìm thấy ảnh tham quan.');
    }
    try {
      return {
        mimeType: photo.mime_type,
        data: await readFile(filePath),
      };
    } catch (error) {
      if (this.hasErrorCode(error, 'ENOENT')) {
        throw new NotFoundException('Không tìm thấy ảnh tham quan.');
      }
      throw error;
    }
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho lịch sử tham quan.',
      );
    }
    this.pool ??= new Pool({
      host: this.configService.get<string>('DB_HOST') || 'localhost',
      port: Number(this.configService.get<string>('DB_PORT')) || 5432,
      user: this.configService.get<string>('DB_USERNAME') || 'postgres',
      password,
      database: this.configService.get<string>('DB_DATABASE') || 'du_lich_na',
    });
    return this.pool;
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
