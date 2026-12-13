import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { writeFile, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import {
  matchMediaTarget,
  type MediaTargetMatchResult,
} from './media-target-matcher.js';
import {
  GoogleDriveStorageService,
  type DriveMediaInfo,
  type DriveMediaDownload,
} from './google-drive-storage.service.js';
import {
  googleDriveFileId,
  googleDriveProxyUrl,
} from './google-drive-file-url.js';
import {
  LocalMediaStorageService,
  type LocalMediaType,
} from './local-media-storage.service.js';

type MediaTargetType =
  'destination' | 'artifact' | 'festival' | 'cultural-event';
type JsonRecord = Record<string, unknown>;

export interface MediaTarget {
  targetType: MediaTargetType;
  id: number;
  code: string;
  name: string;
  category: string;
}

export interface MediaRowsPage {
  rows: JsonRecord[];
  total: number;
  page: number;
  pageSize: number;
}

const PAGE_SIZE = 24;
const MAX_TARGET_MATCH_PATHS = 100;
const FEATURED_BACKGROUND_SETTING_KEY = 'destination-panorama';
const DESTINATION_COVER_SETTING_PREFIX = 'destination-cover:';
const MEDIA_FIELDS = [
  'loai_media',
  'tieu_de',
  'duong_dan_file',
  'duong_dan_local',
  'tieu_de_en',
  'mo_ta',
  'mo_ta_en',
  'thumbnail',
  'thu_tu_hien_thi',
  'file_3d',
  'so_diem_360',
  'anh_360',
  'vi_do',
  'kinh_do',
  'dinh_dang_file',
  'kich_thuoc_file',
  'trang_thai',
  'nguoi_tao',
] as const;

@Injectable()
export class MediaService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly googleDriveStorage: GoogleDriveStorageService,
    private readonly localMediaStorage: LocalMediaStorageService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.configService.get<string>('DB_PASSWORD')) return;
    await this.getPool().query(
      `ALTER TABLE ${this.schema}."media"
       ADD COLUMN IF NOT EXISTS duong_dan_local text`,
    );
    await this.getPool().query(
      `CREATE INDEX IF NOT EXISTS "idx_media_catalog_lookup"
       ON ${this.schema}."media"
         (doi_tuong_loai, ma_thuc_the, loai_media, thu_tu_hien_thi, id)`,
    );
    await this.getPool().query(
      `CREATE TABLE IF NOT EXISTS ${this.schema}."media_feature_settings" (
         setting_key text PRIMARY KEY,
         media_id bigint NOT NULL,
         updated_at timestamptz NOT NULL DEFAULT now()
       )`,
    );
    await this.getPool().query(
      `CREATE TABLE IF NOT EXISTS ${this.schema}."media_feature_items" (
         setting_key text NOT NULL,
         media_id bigint NOT NULL,
         display_order integer NOT NULL CHECK (display_order >= 0),
         updated_at timestamptz NOT NULL DEFAULT now(),
         PRIMARY KEY (setting_key, media_id),
         UNIQUE (setting_key, display_order)
       )`,
    );
    await this.getPool().query(
      `INSERT INTO ${this.schema}."media_feature_items"
         (setting_key, media_id, display_order, updated_at)
       SELECT setting_key, media_id, 0, updated_at
       FROM ${this.schema}."media_feature_settings"
       ON CONFLICT (setting_key, media_id) DO NOTHING`,
    );
  }

  async getTargets(): Promise<MediaTarget[]> {
    const schema = this.schema;
    const [destinations, artifacts, festivals, culturalEvents] =
      await Promise.all([
        this.getPool().query<{
          id: number;
          code: string;
          name: string;
          level: string | null;
        }>(
          `SELECT id, ma_thuc_the AS code, ten_tieng_viet AS name, cap_do AS level
         FROM ${schema}."thuc_the_diem_den"
         WHERE cap_do IN ('zone', 'sub-zone', 'point')
         ORDER BY CASE cap_do
                    WHEN 'zone' THEN 0
                    WHEN 'sub-zone' THEN 1
                    ELSE 2
                  END, ten_tieng_viet, id`,
        ),
        this.getPool().query<{
          id: number;
          code: string | null;
          name: string;
        }>(
          `SELECT id, ma_hien_vat AS code, ten_hien_vat AS name
         FROM ${schema}."hien_vat"
         ORDER BY ten_hien_vat, id`,
        ),
        this.getPool().query<{
          id: number;
          code: string;
          name: string;
        }>(
          `SELECT id::integer AS id,
                'API-VHTTDL-LH-' || id::text AS code,
                ten_le_hoi AS name
         FROM ${schema}."vhttdl_le_hoi"
         ORDER BY ten_le_hoi, id`,
        ),
        this.getPool().query<{
          id: number;
          code: string;
          name: string;
        }>(
          `SELECT id::integer AS id,
                'API-VHTTDL-SK-' || id::text AS code,
                ten_su_kien AS name
         FROM ${schema}."vhttdl_su_kien_van_hoa"
         ORDER BY ten_su_kien, id`,
        ),
      ]);

    return [
      ...destinations.rows.map((row) => ({
        targetType: 'destination' as const,
        id: row.id,
        code: row.code,
        name: row.name,
        category:
          row.level === 'zone'
            ? 'Khu du lịch'
            : row.level === 'sub-zone'
              ? 'Khu nhỏ'
              : 'Điểm du lịch',
      })),
      ...artifacts.rows.map((row) => ({
        targetType: 'artifact' as const,
        id: row.id,
        code: row.code ?? String(row.id),
        name: row.name,
        category: 'Hiện vật',
      })),
      ...festivals.rows.map((row) => ({
        targetType: 'festival' as const,
        id: row.id,
        code: row.code,
        name: row.name,
        category: 'Lễ hội',
      })),
      ...culturalEvents.rows.map((row) => ({
        targetType: 'cultural-event' as const,
        id: row.id,
        code: row.code,
        name: row.name,
        category: 'Sự kiện văn hóa',
      })),
    ];
  }

  async get360Panoramas(excludeIdValue?: string): Promise<JsonRecord[]> {
    const excludeId = excludeIdValue
      ? this.readPositiveInteger(excludeIdValue, 'Mã media')
      : null;
    const result = await this.getPool().query<JsonRecord>(
      `SELECT id, tieu_de, ma_thuc_the, duong_dan_file
       FROM ${this.schema}."media"
       WHERE loai_media = 'image' AND anh_360 IS TRUE
         AND COALESCE(trang_thai, TRUE)
       AND (
         duong_dan_file LIKE '/api/media/drive/%'
         OR duong_dan_file ILIKE 'https://drive.google.com/%'
       )
         AND ($1::integer IS NULL OR id <> $1)
       ORDER BY tieu_de NULLS LAST, id`,
      [excludeId],
    );
    return result.rows;
  }

  async getPublic360Catalog(): Promise<JsonRecord[]> {
    const result = await this.getPool().query<JsonRecord>(
      `SELECT m.id, m.tieu_de, m.tieu_de_en,
              '/api/public/panoramas/360/' || m.id::text || '/image' AS duong_dan_file,
              m.thumbnail,
              m.ma_thuc_the AS target_id,
              CASE COALESCE(m.doi_tuong_loai, 'thuc_the_diem_den')
                WHEN 'hien_vat' THEN 'artifact'
                WHEN 'vhttdl_le_hoi' THEN 'festival'
                WHEN 'vhttdl_su_kien_van_hoa' THEN 'cultural-event'
                ELSE 'destination'
              END AS target_type,
              CASE
                WHEN COALESCE(m.doi_tuong_loai, 'thuc_the_diem_den') = 'thuc_the_diem_den'
                THEN EXISTS (
                  SELECT 1
                  FROM ${this.schema}."media" photo
                  WHERE photo.ma_thuc_the = m.ma_thuc_the
                    AND photo.doi_tuong_loai = 'thuc_the_diem_den'
                    AND photo.loai_media = 'image'
                    AND photo.anh_360 IS NOT TRUE
                    AND COALESCE(photo.trang_thai, TRUE)
                    AND (
                      photo.duong_dan_file LIKE '/api/media/drive/%'
                      OR photo.duong_dan_file ILIKE 'https://drive.google.com/%'
                    )
                )
                ELSE FALSE
              END AS has_regular_image,
              m.mo_ta, m.mo_ta_en, m.vi_do, m.kinh_do,
              COALESCE(destination.ten_tieng_viet, artifact.ten_hien_vat,
                       festival.ten_le_hoi, cultural_event.ten_su_kien) AS object_title,
              COALESCE((
                SELECT jsonb_agg(
                         jsonb_build_object(
                           'id', h.id,
                           'targetId', target.id,
                           'targetTitle', COALESCE(NULLIF(h.tieu_de, ''), target.tieu_de),
                           'yaw', h.yaw,
                           'pitch', h.pitch
                         ) ORDER BY h.thu_tu_hien_thi, h.id
                       )
                FROM ${this.schema}."media_360_hotspots" h
                JOIN ${this.schema}."media" target
                  ON target.id = h.target_media_id
                 AND target.loai_media = 'image'
                 AND target.anh_360 IS TRUE
                 AND COALESCE(target.trang_thai, TRUE)
                 AND (
                   target.duong_dan_file LIKE '/api/media/drive/%'
                   OR target.duong_dan_file ILIKE 'https://drive.google.com/%'
                 )
                WHERE h.source_media_id = m.id
              ), '[]'::jsonb) AS hotspots
       FROM ${this.schema}."media" m
       LEFT JOIN ${this.schema}."thuc_the_diem_den" destination
         ON m.ma_thuc_the = destination.id::text
        AND COALESCE(m.doi_tuong_loai, 'thuc_the_diem_den') = 'thuc_the_diem_den'
       LEFT JOIN ${this.schema}."hien_vat" artifact
         ON m.ma_thuc_the = artifact.id::text
        AND m.doi_tuong_loai = 'hien_vat'
       LEFT JOIN ${this.schema}."vhttdl_le_hoi" festival
         ON m.ma_thuc_the = festival.id::text
        AND m.doi_tuong_loai = 'vhttdl_le_hoi'
       LEFT JOIN ${this.schema}."vhttdl_su_kien_van_hoa" cultural_event
         ON m.ma_thuc_the = cultural_event.id::text
        AND m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'
       WHERE m.loai_media = 'image'
         AND m.anh_360 IS TRUE
         AND COALESCE(m.trang_thai, TRUE)
         AND (
           m.duong_dan_file LIKE '/api/media/drive/%'
           OR m.duong_dan_file ILIKE 'https://drive.google.com/%'
         )
       ORDER BY object_title NULLS LAST, m.thu_tu_hien_thi NULLS LAST, m.id
       LIMIT 500`,
    );
    return result.rows;
  }

  async getFeaturedPanoramas(): Promise<{ mediaIds: string[] }> {
    const result = await this.getPool().query<{ media_id: string }>(
      `SELECT item.media_id::text AS media_id
       FROM ${this.schema}."media_feature_items" item
       JOIN ${this.schema}."media" media ON media.id = item.media_id
       WHERE item.setting_key = $1
         AND media.loai_media = 'image'
         AND media.anh_360 IS TRUE
         AND COALESCE(media.trang_thai, TRUE)
         AND COALESCE(media.doi_tuong_loai, 'thuc_the_diem_den') IN (
           'thuc_the_diem_den', 'vhttdl_le_hoi', 'vhttdl_su_kien_van_hoa'
         )
         AND (
           media.duong_dan_file LIKE '/api/media/drive/%'
           OR media.duong_dan_file ILIKE 'https://drive.google.com/%'
         )
       ORDER BY item.display_order, item.media_id`,
      [FEATURED_BACKGROUND_SETTING_KEY],
    );
    return { mediaIds: result.rows.map(({ media_id }) => media_id) };
  }

  async getFeaturedBackgroundMedia(): Promise<{ mediaIds: string[] }> {
    const result = await this.getPool().query<{ media_id: string }>(
      `SELECT item.media_id::text AS media_id
       FROM ${this.schema}."media_feature_items" item
       JOIN ${this.schema}."media" media ON media.id = item.media_id
       WHERE item.setting_key = $1
         AND media.loai_media IN ('image', 'video')
         AND COALESCE(media.trang_thai, TRUE)
         AND COALESCE(media.doi_tuong_loai, 'thuc_the_diem_den') IN (
           'thuc_the_diem_den', 'hien_vat', 'vhttdl_le_hoi',
           'vhttdl_su_kien_van_hoa', 'tien_ich', 'danh_nhan'
         )
         AND (
           media.duong_dan_file LIKE '/api/media/drive/%'
           OR media.duong_dan_file LIKE '/media-files/%'
           OR media.duong_dan_file ILIKE 'http://%'
           OR media.duong_dan_file ILIKE 'https://%'
         )
         AND (
           media.anh_360 IS NOT TRUE
           OR media.duong_dan_file LIKE '/api/media/drive/%'
           OR media.duong_dan_file ILIKE 'https://drive.google.com/%'
         )
       ORDER BY item.display_order, item.media_id`,
      [FEATURED_BACKGROUND_SETTING_KEY],
    );
    return { mediaIds: result.rows.map(({ media_id }) => media_id) };
  }

  async getPublicFeaturedBackgroundMedia(): Promise<{ items: JsonRecord[] }> {
    const result = await this.getPool().query<{
      id: string;
      tieu_de: string | null;
      loai_media: 'image' | 'video';
      anh_360: boolean | null;
      duong_dan_file: string;
      thumbnail: string | null;
    }>(
      `SELECT media.id::text AS id, media.tieu_de, media.loai_media,
              media.anh_360, media.duong_dan_file, media.thumbnail
       FROM ${this.schema}."media_feature_items" item
       JOIN ${this.schema}."media" media ON media.id = item.media_id
       WHERE item.setting_key = $1
         AND media.loai_media IN ('image', 'video')
         AND COALESCE(media.trang_thai, TRUE)
         AND COALESCE(media.doi_tuong_loai, 'thuc_the_diem_den') IN (
           'thuc_the_diem_den', 'hien_vat', 'vhttdl_le_hoi',
           'vhttdl_su_kien_van_hoa', 'tien_ich', 'danh_nhan'
         )
         AND (
           media.duong_dan_file LIKE '/api/media/drive/%'
           OR media.duong_dan_file LIKE '/media-files/%'
           OR media.duong_dan_file ILIKE 'http://%'
           OR media.duong_dan_file ILIKE 'https://%'
         )
         AND (
           media.anh_360 IS NOT TRUE
           OR media.duong_dan_file LIKE '/api/media/drive/%'
           OR media.duong_dan_file ILIKE 'https://drive.google.com/%'
         )
       ORDER BY item.display_order, item.media_id`,
      [FEATURED_BACKGROUND_SETTING_KEY],
    );
    return {
      items: result.rows.flatMap((media) => {
        const isPanorama =
          media.loai_media === 'image' && media.anh_360 === true;
        const url = this.publicBackgroundMediaUrl(
          media.duong_dan_file,
          media.id,
          isPanorama,
        );
        if (!url) return [];
        return [
          {
            id: media.id,
            title: media.tieu_de?.trim() || `Media #${media.id}`,
            type: media.loai_media,
            isPanorama,
            url,
            thumbnailUrl: media.thumbnail
              ? this.publicBackgroundMediaUrl(media.thumbnail, media.id, false)
              : null,
          },
        ];
      }),
    };
  }

  async setFeaturedBackgroundMedia(
    input: unknown,
  ): Promise<{ mediaIds: string[] }> {
    const body = this.readBody(input);
    if (!Array.isArray(body.mediaIds) || body.mediaIds.length > 20) {
      throw new BadRequestException('Chọn tối đa 20 media cho ảnh nền.');
    }
    const mediaIds = body.mediaIds.map((value, index) =>
      this.readPositiveInteger(value, `Media nền thứ ${index + 1}`),
    );
    if (new Set(mediaIds).size !== mediaIds.length) {
      throw new BadRequestException('Danh sách media nền bị trùng.');
    }

    if (mediaIds.length) {
      const available = await this.getPool().query<{ id: number }>(
        `SELECT id
         FROM ${this.schema}."media"
         WHERE id = ANY($1::bigint[])
           AND loai_media IN ('image', 'video')
           AND COALESCE(trang_thai, TRUE)
           AND COALESCE(doi_tuong_loai, 'thuc_the_diem_den') IN (
             'thuc_the_diem_den', 'hien_vat', 'vhttdl_le_hoi',
             'vhttdl_su_kien_van_hoa', 'tien_ich', 'danh_nhan'
           )
           AND (
             duong_dan_file LIKE '/api/media/drive/%'
             OR duong_dan_file LIKE '/media-files/%'
             OR duong_dan_file ILIKE 'http://%'
             OR duong_dan_file ILIKE 'https://%'
           )
           AND (
             anh_360 IS NOT TRUE
             OR duong_dan_file LIKE '/api/media/drive/%'
             OR duong_dan_file ILIKE 'https://drive.google.com/%'
           )`,
        [mediaIds],
      );
      if (available.rows.length !== mediaIds.length) {
        throw new NotFoundException(
          'Một hoặc nhiều media nền không còn khả dụng.',
        );
      }
    }

    await this.replaceFeaturedMediaItems(
      FEATURED_BACKGROUND_SETTING_KEY,
      mediaIds,
    );
    return { mediaIds: mediaIds.map(String) };
  }

  private publicBackgroundMediaUrl(
    sourceValue: string,
    mediaId: string,
    isPanorama: boolean,
  ): string | null {
    const source = sourceValue.trim();
    if (isPanorama) return `/api/public/panoramas/360/${mediaId}/image`;
    const driveProxyMatch = /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u.exec(
      source,
    );
    if (driveProxyMatch) {
      return `/api/public/media/drive/${encodeURIComponent(driveProxyMatch[1])}`;
    }
    let url: URL;
    try {
      url = new URL(source);
    } catch {
      if (source.startsWith('/media-files/')) return source;
      return null;
    }
    if (url.hostname === 'drive.google.com') {
      const fileId =
        url.pathname.match(/(?:^|\/)file\/d\/([A-Za-z0-9_-]{10,200})/u)?.[1] ??
        url.searchParams.get('id');
      return fileId && /^[A-Za-z0-9_-]{10,200}$/u.test(fileId)
        ? `/api/public/media/drive/${encodeURIComponent(fileId)}`
        : null;
    }
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  }

  async setFeaturedPanoramas(input: unknown): Promise<{ mediaIds: string[] }> {
    const body = this.readBody(input);
    if (!Array.isArray(body.mediaIds) || body.mediaIds.length > 20) {
      throw new BadRequestException(
        'Chọn tối đa 20 ảnh 360° cho ảnh nền.',
      );
    }
    const mediaIds = body.mediaIds.map((value, index) =>
      this.readPositiveInteger(value, `Ảnh 360° thứ ${index + 1}`),
    );
    if (new Set(mediaIds).size !== mediaIds.length) {
      throw new BadRequestException('Danh sách ảnh 360° bị trùng.');
    }

    if (mediaIds.length) {
      const available = await this.getPool().query<{ id: number }>(
        `SELECT id
         FROM ${this.schema}."media"
         WHERE id = ANY($1::bigint[])
           AND loai_media = 'image'
           AND anh_360 IS TRUE
           AND COALESCE(trang_thai, TRUE)
           AND COALESCE(doi_tuong_loai, 'thuc_the_diem_den') IN (
             'thuc_the_diem_den', 'vhttdl_le_hoi', 'vhttdl_su_kien_van_hoa'
           )
           AND (
             duong_dan_file LIKE '/api/media/drive/%'
             OR duong_dan_file ILIKE 'https://drive.google.com/%'
           )`,
        [mediaIds],
      );
      if (available.rows.length !== mediaIds.length) {
        throw new NotFoundException(
          'Một hoặc nhiều ảnh 360° không còn khả dụng.',
        );
      }
    }

    await this.replaceFeaturedMediaItems(
      FEATURED_BACKGROUND_SETTING_KEY,
      mediaIds,
    );
    return { mediaIds: mediaIds.map(String) };
  }

  private async replaceFeaturedMediaItems(
    settingKey: string,
    mediaIds: number[],
  ): Promise<void> {
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      await client.query(
        `DELETE FROM ${this.schema}."media_feature_items"
         WHERE setting_key = $1`,
        [settingKey],
      );
      for (const [displayOrder, mediaId] of mediaIds.entries()) {
        await client.query(
          `INSERT INTO ${this.schema}."media_feature_items"
             (setting_key, media_id, display_order, updated_at)
           VALUES ($1, $2, $3, now())`,
          [settingKey, mediaId, displayOrder],
        );
      }
      if (mediaIds.length) {
        await client.query(
          `INSERT INTO ${this.schema}."media_feature_settings"
             (setting_key, media_id, updated_at)
           VALUES ($1, $2, now())
           ON CONFLICT (setting_key)
           DO UPDATE SET media_id = EXCLUDED.media_id, updated_at = now()`,
          [settingKey, mediaIds[0]],
        );
      } else {
        await client.query(
          `DELETE FROM ${this.schema}."media_feature_settings"
           WHERE setting_key = $1`,
          [settingKey],
        );
      }
      await client.query('COMMIT');
      transactionStarted = false;
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getDestinationCoverImages(
    destinationIdValue: string,
  ): Promise<{ mediaIds: string[] }> {
    const destinationId = this.readPositiveInteger(
      destinationIdValue,
      'Mã địa điểm',
    );
    await this.requireTarget('destination', destinationId);
    const result = await this.getPool().query<{ media_id: string }>(
      `SELECT item.media_id::text AS media_id
       FROM ${this.schema}."media_feature_items" item
       JOIN ${this.schema}."media" media ON media.id = item.media_id
       WHERE item.setting_key = $1
         AND media.ma_thuc_the = $2::text
         AND media.doi_tuong_loai = 'thuc_the_diem_den'
         AND media.loai_media = 'image'
         AND COALESCE(media.anh_360, FALSE) IS FALSE
         AND COALESCE(media.trang_thai, TRUE)
         AND COALESCE(media.tieu_de, '') !~ '^\\[detail-section:[a-z0-9_-]+'
       ORDER BY item.display_order, item.media_id`,
      [`${DESTINATION_COVER_SETTING_PREFIX}${destinationId}`, destinationId],
    );
    return { mediaIds: result.rows.map(({ media_id }) => media_id) };
  }

  async setDestinationCoverImages(
    destinationIdValue: string,
    input: unknown,
  ): Promise<{ mediaIds: string[] }> {
    const destinationId = this.readPositiveInteger(
      destinationIdValue,
      'Mã địa điểm',
    );
    await this.requireTarget('destination', destinationId);
    const body = this.readBody(input);
    if (!Array.isArray(body.mediaIds)) {
      throw new BadRequestException('Hãy chọn danh sách ảnh đại diện hợp lệ.');
    }
    const mediaIds = body.mediaIds.map((value, index) =>
      this.readPositiveInteger(value, `Ảnh đại diện thứ ${index + 1}`),
    );
    if (new Set(mediaIds).size !== mediaIds.length) {
      throw new BadRequestException('Danh sách ảnh đại diện bị trùng.');
    }

    if (mediaIds.length) {
      const available = await this.getPool().query<{ id: number }>(
        `SELECT id
         FROM ${this.schema}."media"
         WHERE id = ANY($1::bigint[])
           AND ma_thuc_the = $2::text
           AND doi_tuong_loai = 'thuc_the_diem_den'
           AND loai_media = 'image'
           AND COALESCE(anh_360, FALSE) IS FALSE
           AND COALESCE(trang_thai, TRUE)
           AND COALESCE(tieu_de, '') !~ '^\\[detail-section:[a-z0-9_-]+'`,
        [mediaIds, destinationId],
      );
      if (available.rows.length !== mediaIds.length) {
        throw new NotFoundException(
          'Một hoặc nhiều ảnh đại diện không còn khả dụng.',
        );
      }
    }

    const settingKey = `${DESTINATION_COVER_SETTING_PREFIX}${destinationId}`;
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      await client.query(
        `DELETE FROM ${this.schema}."media_feature_items"
         WHERE setting_key = $1`,
        [settingKey],
      );
      for (const [displayOrder, mediaId] of mediaIds.entries()) {
        await client.query(
          `INSERT INTO ${this.schema}."media_feature_items"
             (setting_key, media_id, display_order, updated_at)
           VALUES ($1, $2, $3, now())`,
          [settingKey, mediaId, displayOrder],
        );
      }
      await client.query('COMMIT');
      transactionStarted = false;
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return { mediaIds: mediaIds.map(String) };
  }

  async getPublic360Media(
    mediaIdValue: string,
    range?: string,
  ): Promise<DriveMediaDownload> {
    const mediaId = this.readPositiveInteger(mediaIdValue, 'Mã ảnh 360');
    const result = await this.getPool().query<{
      duong_dan_file: string;
    }>(
      `SELECT media.duong_dan_file
       FROM ${this.schema}."media" media
       WHERE media.id = $1
         AND media.loai_media = 'image'
         AND media.anh_360 IS TRUE
         AND COALESCE(media.trang_thai, TRUE)
         AND (
           media.duong_dan_file LIKE '/api/media/drive/%'
           OR media.duong_dan_file ILIKE 'https://drive.google.com/%'
         )`,
      [mediaId],
    );
    return this.getPublicImage(
      result.rows[0]?.duong_dan_file,
      range,
      'Không tìm thấy ảnh 360 công khai.',
    );
  }

  async getPublicDestinationImage(
    destinationIdValue: string,
    range?: string,
  ): Promise<DriveMediaDownload> {
    const destinationId = this.readPositiveInteger(
      destinationIdValue,
      'Mã điểm đến',
    );
    const result = await this.getPool().query<{
      duong_dan_file: string;
    }>(
      `SELECT COALESCE(
         CASE
           WHEN BTRIM(media.thumbnail) LIKE '/api/media/drive/%'
             OR BTRIM(media.thumbnail) ILIKE 'https://drive.google.com/%'
             THEN NULLIF(BTRIM(media.thumbnail), '')
         END,
         media.duong_dan_file,
         NULLIF(BTRIM(destination.logo), '')
       ) AS duong_dan_file
       FROM ${this.schema}."thuc_the_diem_den" destination
       LEFT JOIN LATERAL (
         SELECT media.thumbnail, media.duong_dan_file
         FROM ${this.schema}."media" media
         WHERE media.ma_thuc_the = destination.id::text
           AND media.doi_tuong_loai = 'thuc_the_diem_den'
           AND media.loai_media = 'image'
           AND media.anh_360 IS NOT TRUE
           AND COALESCE(media.trang_thai, TRUE)
           AND (
             media.duong_dan_file LIKE '/api/media/drive/%'
             OR media.duong_dan_file ILIKE 'https://drive.google.com/%'
           )
         ORDER BY media.thu_tu_hien_thi NULLS LAST, media.id
         LIMIT 1
       ) media ON TRUE
       WHERE destination.id = $1
         AND COALESCE(destination.trang_thai, TRUE)
       LIMIT 1`,
      [destinationId],
    );
    return this.getPublicImage(
      result.rows[0]?.duong_dan_file,
      range,
      'Không tìm thấy ảnh điểm đến công khai.',
    );
  }

  async getPublicEventImage(
    sourceValue: string,
    eventIdValue: string,
    range?: string,
  ): Promise<DriveMediaDownload> {
    const eventId = this.readPositiveInteger(eventIdValue, 'Mã sự kiện');
    const source: {
      table: string;
      objectType: string;
    } | null =
      sourceValue === 'festivals'
        ? { table: 'vhttdl_le_hoi', objectType: 'vhttdl_le_hoi' }
        : sourceValue === 'cultural-events'
          ? {
              table: 'vhttdl_su_kien_van_hoa',
              objectType: 'vhttdl_su_kien_van_hoa',
            }
          : null;
    if (!source) {
      throw new NotFoundException('Không tìm thấy ảnh sự kiện công khai.');
    }

    const result = await this.getPool().query<{
      duong_dan_file: string;
    }>(
      `SELECT COALESCE(cover.duong_dan_file, event.logo) AS duong_dan_file
       FROM ${this.schema}."${source.table}" event
       LEFT JOIN LATERAL (
         SELECT COALESCE(
                  NULLIF(BTRIM(media.thumbnail), ''),
                  media.duong_dan_file
                ) AS duong_dan_file
         FROM ${this.schema}."media" media
         WHERE media.ma_thuc_the = event.id::text
           AND media.doi_tuong_loai = $2
           AND media.loai_media = 'image'
           AND media.anh_360 IS NOT TRUE
           AND COALESCE(media.trang_thai, TRUE)
           AND (
             COALESCE(NULLIF(BTRIM(media.thumbnail), ''), media.duong_dan_file)
               LIKE '/api/media/drive/%'
             OR COALESCE(NULLIF(BTRIM(media.thumbnail), ''), media.duong_dan_file)
               ILIKE 'https://drive.google.com/%'
           )
         ORDER BY media.thu_tu_hien_thi NULLS LAST, media.id
         LIMIT 1
       ) cover ON TRUE
       WHERE event.id = $1`,
      [eventId, source.objectType],
    );
    return this.getPublicImage(
      result.rows[0]?.duong_dan_file,
      range,
      'Không tìm thấy ảnh sự kiện công khai.',
    );
  }

  async getPublicDriveMedia(
    fileIdValue: string,
    range?: string,
  ): Promise<DriveMediaDownload> {
    const fileId = googleDriveFileId(googleDriveProxyUrl(fileIdValue));
    if (!fileId) {
      throw new BadRequestException('Mã tệp Google Drive không hợp lệ.');
    }
    const result = await this.getPool().query<{
      duong_dan_file: string;
      duong_dan_local: string | null;
      loai_media: 'image' | LocalMediaType;
    }>(
      `SELECT $2::text AS duong_dan_file,
              CASE WHEN POSITION($1 IN media.duong_dan_file) > 0
                        OR POSITION($1 IN media.thumbnail) > 0
                   THEN media.duong_dan_local
                   ELSE NULL
              END AS duong_dan_local,
              media.loai_media
       FROM ${this.schema}."media" media
       WHERE COALESCE(media.trang_thai, TRUE)
         AND media.loai_media IN ('image', 'audio', 'video')
         AND COALESCE(media.doi_tuong_loai, 'thuc_the_diem_den') IN (
           'thuc_the_diem_den', 'hien_vat', 'vhttdl_le_hoi',
           'vhttdl_su_kien_van_hoa', 'tien_ich', 'danh_nhan'
         )
         AND (
           POSITION($1 IN media.duong_dan_file) > 0
           OR POSITION($1 IN media.thumbnail) > 0
         )
       ORDER BY media.id
       LIMIT 1`,
      [fileId, googleDriveProxyUrl(fileId)],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Không tìm thấy media công khai.');
    }
    if (row.loai_media !== 'image') {
      const localMedia = await this.localMediaStorage.localDownload(
        row.duong_dan_local,
        row.loai_media,
        range,
      );
      if (localMedia) return localMedia;
    }
    try {
      return await this.googleDriveStorage.downloadMedia(fileId, range);
    } catch (driveError) {
      if (row.loai_media === 'image') throw driveError;
      const localMedia = await this.localMediaStorage.localDownload(
        row.duong_dan_local,
        row.loai_media,
        range,
      );
      if (localMedia) return localMedia;
      throw driveError;
    }
  }

  async get360Hotspots(sourceIdValue: string): Promise<JsonRecord[]> {
    const sourceId = this.readPositiveInteger(sourceIdValue, 'Mã ảnh 360');
    const result = await this.getPool().query<JsonRecord>(
      `SELECT h.id, h.target_media_id, h.yaw, h.pitch, h.tieu_de,
              target.tieu_de AS target_title
       FROM ${this.schema}."media_360_hotspots" h
       JOIN ${this.schema}."media" target ON target.id = h.target_media_id
       WHERE h.source_media_id = $1
       ORDER BY h.thu_tu_hien_thi, h.id`,
      [sourceId],
    );
    return result.rows;
  }

  async replace360Hotspots(
    sourceIdValue: string,
    input: unknown,
  ): Promise<{ hotspots: JsonRecord[] }> {
    const sourceId = this.readPositiveInteger(sourceIdValue, 'Mã ảnh 360');
    const body = this.readBody(input);
    if (!Array.isArray(body.hotspots) || body.hotspots.length > 100) {
      throw new BadRequestException(
        'Danh sách điểm chuyển ảnh phải là mảng, tối đa 100 điểm.',
      );
    }

    const hotspots = body.hotspots.map((value, index) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new BadRequestException(`Điểm chuyển ảnh ${index + 1} không hợp lệ.`);
      }
      const hotspot = value as JsonRecord;
      const targetId = this.readPositiveInteger(
        hotspot.targetMediaId,
        `Ảnh đích tại điểm ${index + 1}`,
      );
      if (targetId === sourceId) {
        throw new BadRequestException('Ảnh 360 không thể chuyển tới chính nó.');
      }
      return {
        targetId,
        yaw: this.readCoordinate(hotspot.yaw, 'Yaw', -180, 180),
        pitch: this.readCoordinate(hotspot.pitch, 'Pitch', -90, 90),
        title: this.optionalString(hotspot.title, 'Tiêu đề điểm chuyển ảnh'),
      };
    });

    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      const targetIds = [...new Set(hotspots.map(({ targetId }) => targetId))];
      if (targetIds.length) {
        const sourceResult = await client.query<{ id: number }>(
          `SELECT id FROM ${this.schema}."media"
           WHERE id = $1 AND loai_media = 'image' AND anh_360 IS TRUE`,
          [sourceId],
        );
        if (!sourceResult.rows[0]) {
          throw new BadRequestException(
            'Ảnh nguồn chưa được đánh dấu là ảnh 360°.',
          );
        }
        const targetsResult = await client.query<{ id: number }>(
          `SELECT id FROM ${this.schema}."media"
           WHERE id = ANY($1::integer[])
             AND loai_media = 'image' AND anh_360 IS TRUE`,
          [targetIds],
        );
        if (targetsResult.rows.length !== targetIds.length) {
          throw new BadRequestException(
            'Mọi ảnh đích phải là ảnh 360° đang có trong thư viện.',
          );
        }
      }

      await client.query(
        `DELETE FROM ${this.schema}."media_360_hotspots"
         WHERE source_media_id = $1`,
        [sourceId],
      );
      for (const [index, hotspot] of hotspots.entries()) {
        await client.query(
          `INSERT INTO ${this.schema}."media_360_hotspots"
             (source_media_id, target_media_id, yaw, pitch, tieu_de, thu_tu_hien_thi)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            sourceId,
            hotspot.targetId,
            hotspot.yaw,
            hotspot.pitch,
            hotspot.title,
            index,
          ],
        );
      }
      await client.query('COMMIT');
      transactionStarted = false;
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    return { hotspots: await this.get360Hotspots(sourceIdValue) };
  }

  async matchMediaTargets(
    input: unknown,
  ): Promise<Array<{ path: string; match: MediaTargetMatchResult }>> {
    const body = this.readBody(input);
    if (
      !Array.isArray(body.paths) ||
      body.paths.length === 0 ||
      body.paths.length > MAX_TARGET_MATCH_PATHS
    ) {
      throw new BadRequestException(
        `Gửi từ 1 đến ${MAX_TARGET_MATCH_PATHS} đường dẫn media mỗi lần.`,
      );
    }

    const paths: string[] = [];
    for (const value of body.paths) {
      if (typeof value !== 'string' || !value.trim() || value.length > 512) {
        throw new BadRequestException('Tên tệp hoặc thư mục không hợp lệ.');
      }
      paths.push(value);
    }

    const targets = await this.getTargets();
    return paths.map((filePath) => ({
      path: filePath,
      match: matchMediaTarget(filePath, targets),
    }));
  }

  async checkExistingMediaNames(
    input: unknown,
  ): Promise<{ existingNames: string[] }> {
    const body = this.readBody(input);
    if (!Array.isArray(body.names) || body.names.length > 942) {
      throw new BadRequestException(
        'Danh sách tên media phải có tối đa 942 tệp.',
      );
    }

    const names = [...new Set(
      body.names.filter(
        (value): value is string =>
          typeof value === 'string' &&
          value.trim().length > 0 &&
          value.length <= 512,
      ),
    )];
    if (names.length === 0) return { existingNames: [] };

    const result = await this.getPool().query<{
      duong_dan_file: string | null;
      duong_dan_local: string | null;
    }>(
      `SELECT duong_dan_file, duong_dan_local
       FROM ${this.schema}."media"
       WHERE duong_dan_file = ANY($1::text[])
          OR duong_dan_local = ANY($1::text[])`,
      [names],
    );

    const existingPaths = new Set(
      result.rows.flatMap((row) =>
        [row.duong_dan_file, row.duong_dan_local]
          .filter((path): path is string => typeof path === 'string'),
      ),
    );

    return {
      existingNames: names.filter((name) => existingPaths.has(name)),
    };
  }

  async getUploadFolder(
    targetTypeValue: unknown,
    targetIdValue: unknown,
  ): Promise<string | null> {
    if (!targetTypeValue || targetIdValue === undefined) return null;
    const targetType = this.readTargetType(targetTypeValue);
    const targetId = this.readPositiveInteger(targetIdValue, 'Đối tượng');
    const table =
      targetType === 'artifact'
        ? 'hien_vat'
        : targetType === 'festival'
          ? 'vhttdl_le_hoi'
          : targetType === 'cultural-event'
            ? 'vhttdl_su_kien_van_hoa'
            : 'thuc_the_diem_den';
    const nameExpression =
      targetType === 'artifact'
        ? 'ten_hien_vat'
        : targetType === 'festival'
          ? 'ten_le_hoi'
          : targetType === 'cultural-event'
            ? 'ten_su_kien'
            : 'ten_tieng_viet';
    const levelFilter =
      targetType === 'destination'
        ? ` AND cap_do IN ('zone', 'sub-zone', 'point')`
        : '';
    const result = await this.getPool().query<{ name: string }>(
      `SELECT ${this.quoteIdentifier(nameExpression)} AS name
       FROM ${this.schema}.${this.quoteIdentifier(table)}
       WHERE id = $1${levelFilter}`,
      [targetId],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Không tìm thấy đối tượng cần gắn media.');
    }
    const slug = this.slugify(result.rows[0].name);
    return slug || `doi-tuong-${targetId}`;
  }

  async getRows(
    search: string,
    page: number,
    mediaType = '',
    mediaSource = '',
  ): Promise<MediaRowsPage> {
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }

    const schema = this.schema;
    const term = search.trim();
    const allowedTypes = new Set(['image', 'image360', 'audio', 'video']);
    if (mediaType && !allowedTypes.has(mediaType)) {
      throw new BadRequestException('Loại media lọc không hợp lệ.');
    }
    if (mediaSource && mediaSource !== 'drive') {
      throw new BadRequestException('Nguồn lưu media không hợp lệ.');
    }
    if (mediaSource && mediaType !== 'image') {
      throw new BadRequestException('Chỉ ảnh hỗ trợ lọc theo nguồn lưu Drive.');
    }
    const parameters: unknown[] = [];
    const conditions: string[] = [];
    if (term) {
      parameters.push(`%${term}%`);
      conditions.push(
        `(m.tieu_de ILIKE $${parameters.length}
          OR COALESCE(to_jsonb(m)->>'tieu_de_en', '') ILIKE $${parameters.length}
          OR m.ma_thuc_the ILIKE $${parameters.length}
          OR m.loai_media ILIKE $${parameters.length}
          OR m.mo_ta ILIKE $${parameters.length}
          OR COALESCE(to_jsonb(m)->>'mo_ta_en', '') ILIKE $${parameters.length})`,
      );
    }
    if (mediaType) {
      if (mediaType === 'image360') {
        conditions.push(`m.loai_media = 'image' AND m.anh_360 IS TRUE`);
      } else {
        parameters.push(mediaType);
        conditions.push(`m.loai_media = $${parameters.length}`);
      }
    }
    if (mediaSource === 'drive') {
      conditions.push(
        `(m.duong_dan_file LIKE '/api/media/drive/%'
          OR m.duong_dan_file ILIKE 'https://drive.google.com/%')`,
      );
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countResult = await this.getPool().query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM ${schema}."media" m
       ${where}`,
      parameters,
    );
    const total = Number(countResult.rows[0]?.count ?? 0);
    const offset = (page - 1) * PAGE_SIZE;
    const rowsResult = await this.getPool().query<JsonRecord>(
      `SELECT m.*,
              CASE
                WHEN m.doi_tuong_loai = 'hien_vat' THEN artifact.ten_hien_vat
                WHEN m.doi_tuong_loai = 'vhttdl_le_hoi' THEN festival.ten_le_hoi
                WHEN m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa' THEN cultural_event.ten_su_kien
                ELSE destination.ten_tieng_viet
              END AS target_name,
              CASE
                WHEN m.doi_tuong_loai = 'hien_vat' THEN 'artifact'
                WHEN m.doi_tuong_loai = 'vhttdl_le_hoi' THEN 'festival'
                WHEN m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa' THEN 'cultural-event'
                ELSE 'destination'
              END AS target_type
       FROM ${schema}."media" m
       LEFT JOIN ${schema}."thuc_the_diem_den" destination
         ON m.ma_thuc_the = destination.id::text
        AND COALESCE(m.doi_tuong_loai, 'thuc_the_diem_den') = 'thuc_the_diem_den'
       LEFT JOIN ${schema}."hien_vat" artifact
         ON m.ma_thuc_the = artifact.id::text
        AND m.doi_tuong_loai = 'hien_vat'
       LEFT JOIN ${schema}."vhttdl_le_hoi" festival
         ON m.ma_thuc_the = festival.id::text
        AND m.doi_tuong_loai = 'vhttdl_le_hoi'
       LEFT JOIN ${schema}."vhttdl_su_kien_van_hoa" cultural_event
         ON m.ma_thuc_the = cultural_event.id::text
        AND m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'
       ${where}
       ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id DESC
       LIMIT $${parameters.length + 1} OFFSET $${parameters.length + 2}`,
      [...parameters, PAGE_SIZE, offset],
    );

    return { rows: rowsResult.rows, total, page, pageSize: PAGE_SIZE };
  }

  async getDriveCatalog(
    search: string,
    page: number,
    mediaType = 'image',
    all = false,
  ): Promise<{
    rows: Array<
      DriveMediaInfo & {
        id: string;
        name: string;
        size: number | null;
        folderPath: string;
        isPanorama: boolean;
        url: string;
        mediaRecord: JsonRecord | null;
      }
    >;
    total: number;
    page: number;
    pageSize: number;
  }> {
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }

    const files = await this.googleDriveStorage.listManagedMedia(
      mediaType,
      search,
    );
    const pageSize = all ? Math.max(files.length, 1) : PAGE_SIZE;
    const offset = all ? 0 : (page - 1) * PAGE_SIZE;
    const pageFiles = files.slice(offset, offset + pageSize);
    const urls = pageFiles.map(({ id }) => googleDriveProxyUrl(id));
    const records = urls.length
      ? await this.getPool().query<JsonRecord>(
          `SELECT *
           FROM ${this.schema}."media"
           WHERE loai_media = $1 AND duong_dan_file = ANY($2::text[])`,
          [mediaType, urls],
        )
      : { rows: [] as JsonRecord[] };
    const recordsByUrl = new Map(
      records.rows.map((record) => [record.duong_dan_file, record]),
    );

    return {
      rows: pageFiles.map((file) => {
        const url = googleDriveProxyUrl(file.id);
        return {
          ...file,
          url,
          mediaRecord: recordsByUrl.get(url) ?? null,
        };
      }),
      total: files.length,
      page,
      pageSize,
    };
  }

  async getRow(idValue: string): Promise<JsonRecord> {
    const id = this.readPositiveInteger(idValue, 'Mã media');
    const result = await this.getPool().query<JsonRecord>(
      `SELECT * FROM ${this.schema}."media" WHERE id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Không tìm thấy bản ghi media cần sửa.');
    }
    return row;
  }

  async hideSectionImage(idValue: string): Promise<{ hidden: true }> {
    const id = this.readPositiveInteger(idValue, 'Mã ảnh minh họa');
    const result = await this.getPool().query(
      `DELETE FROM ${this.schema}."media"
       WHERE id = $1
         AND loai_media = 'image'
         AND tieu_de ~ '^\\[detail-section:[a-z0-9_-]+(:p[0-9]+)?\\]'
       RETURNING id`,
      [id],
    );
    if (result.rowCount === 0) {
      throw new NotFoundException(
        'Không tìm thấy ảnh minh họa trong đoạn cần ẩn.',
      );
    }
    return { hidden: true };
  }

  async hideSectionMedia(idValue: string): Promise<{ hidden: true }> {
    const id = this.readPositiveInteger(idValue, 'Mã media minh họa');
    const result = await this.getPool().query(
      `DELETE FROM ${this.schema}."media"
       WHERE id = $1
         AND loai_media IN ('image', 'video')
         AND tieu_de ~ '^\\[detail-section:[a-z0-9_-]+(:p[0-9]+)?\\]'
       RETURNING id`,
      [id],
    );
    if (result.rowCount === 0) {
      throw new NotFoundException(
        'Không tìm thấy media trong đoạn nội dung cần gỡ.',
      );
    }
    return { hidden: true };
  }

  async syncDriveMediaToLocal(
    onProgress?: (completed: number, total: number) => void,
  ): Promise<{
    scanned: number;
    copied: number;
    skipped: number;
    failures: Array<{ id: number; message: string }>;
  }> {
    const result = await this.getPool().query<{
      id: number;
      loai_media: LocalMediaType;
      duong_dan_file: string;
      duong_dan_local: string | null;
    }>(
      `SELECT id, loai_media, duong_dan_file, duong_dan_local
       FROM ${this.schema}."media"
       WHERE loai_media IN ('audio', 'video')
         AND NULLIF(BTRIM(duong_dan_file), '') IS NOT NULL
       ORDER BY id`,
    );
    let copied = 0;
    let skipped = 0;
    const failures: Array<{ id: number; message: string }> = [];

    for (const [index, row] of result.rows.entries()) {
      try {
        const fileId = googleDriveFileId(row.duong_dan_file);
        if (!fileId) {
          skipped += 1;
          continue;
        }

        const info = await this.googleDriveStorage.getMediaInfo(fileId);
        if (info.mediaType !== row.loai_media) {
          throw new BadRequestException(
            `Loại media trong cơ sở dữ liệu không khớp với Google Drive (${info.mediaType}).`,
          );
        }

        const localUrl = this.localMediaStorage.driveLocalUrl(
          fileId,
          info.mediaType,
          info.mimeType,
        );
        const alreadyArchived =
          await this.localMediaStorage.hasLocalFile(localUrl, info.mediaType);
        if (!alreadyArchived) {
          const download = await this.googleDriveStorage.downloadMedia(
            fileId,
            undefined,
            info,
          );
          await this.localMediaStorage.archiveDriveStream(
            fileId,
            info.mediaType,
            download.mimeType,
            download.stream,
          );
          copied += 1;
        } else {
          skipped += 1;
        }

        if (row.duong_dan_local !== localUrl) {
          await this.getPool().query(
            `UPDATE ${this.schema}."media"
             SET duong_dan_local = $1
             WHERE id = $2 AND duong_dan_file = $3`,
            [localUrl, row.id, row.duong_dan_file],
          );
        }
      } catch (error) {
        failures.push({
          id: row.id,
          message:
            error instanceof Error ? error.message : 'Lỗi không xác định.',
        });
      } finally {
        onProgress?.(index + 1, result.rows.length);
      }
    }

    return {
      scanned: result.rows.length,
      copied,
      skipped,
      failures,
    };
  }

  async create(input: unknown): Promise<JsonRecord> {
    const record = this.readMediaInput(this.readBody(input));
    const targetType = this.readTargetType(record.targetType);
    const targetId = this.readPositiveInteger(record.targetId, 'Đối tượng');
    await this.requireTarget(targetType, targetId);
    await this.normalizeDriveMedia(record);

    const values = MEDIA_FIELDS.map((field) => record[field] ?? null);
    const targetCode = String(targetId);
    const objectType = this.objectTypeFor(targetType);
    const columns = ['ma_thuc_the', 'doi_tuong_loai', ...MEDIA_FIELDS].map(
      (column) => this.quoteIdentifier(column),
    );
    const placeholders = values.map((_, index) => `$${index + 3}`);
    const result = await this.getPool().query<JsonRecord>(
      `INSERT INTO ${this.schema}."media"
         (${columns.join(', ')})
       VALUES ($1, $2, ${placeholders.join(', ')})
       RETURNING *`,
      [targetCode, objectType, ...values],
    );
    return result.rows[0]!;
  }

  async update(idValue: string, input: unknown): Promise<JsonRecord> {
    const id = this.readPositiveInteger(idValue, 'Mã media');
    const body = this.readBody(input);
    const record = this.readMediaInput(body);
    const targetType = this.readTargetType(record.targetType);
    const targetId = this.readPositiveInteger(record.targetId, 'Đối tượng');
    await this.requireTarget(targetType, targetId);
    await this.normalizeDriveMedia(record);

    const fields = MEDIA_FIELDS.filter(
      (field) => field === 'duong_dan_local' || Object.hasOwn(body, field),
    );
    const values = fields.map((field) => record[field] ?? null);
    const objectType = this.objectTypeFor(targetType);
    const assignments = [
      'ma_thuc_the = $1',
      'doi_tuong_loai = $2',
      ...fields.map(
        (field, index) => `${this.quoteIdentifier(field)} = $${index + 3}`,
      ),
    ];
    const result = await this.getPool().query<JsonRecord>(
      `UPDATE ${this.schema}."media"
       SET ${assignments.join(', ')}
       WHERE id = $${values.length + 3}
       RETURNING *`,
      [String(targetId), objectType, ...values, id],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Không tìm thấy bản ghi media cần sửa.');
    }
    return result.rows[0];
  }

  async replaceFromUrl(
    idValue: string,
    input: unknown,
  ): Promise<JsonRecord> {
    const id = this.readPositiveInteger(idValue, 'Mã media');
    const body = this.readBody(input);
    const urlValue = this.optionalString(body.url, 'Đường dẫn media');
    if (!urlValue) {
      throw new BadRequestException('Hãy nhập đường dẫn media.');
    }

    const googleFileId = googleDriveFileId(urlValue);
    if (googleFileId) {
      const mediaInfo =
        await this.googleDriveStorage.getMediaInfo(googleFileId);
      const localUrl = await this.archiveDriveMedia(googleFileId, mediaInfo);
      const result = await this.getPool().query<JsonRecord>(
        `UPDATE ${this.schema}."media"
         SET duong_dan_file = $1,
             duong_dan_local = $2,
             loai_media = $3,
             dinh_dang_file = $4,
             kich_thuoc_file = $5
         WHERE id = $6
         RETURNING *`,
        [
          googleDriveProxyUrl(googleFileId),
          localUrl,
          mediaInfo.mediaType,
          mediaInfo.mimeType.split('/')[1] ?? null,
          mediaInfo.size,
          id,
        ],
      );
      if (!result.rows[0]) {
        throw new NotFoundException('Không tìm thấy bản ghi media cần thay thế.');
      }
      return result.rows[0];
    }

    let mediaUrl: URL;
    try {
      mediaUrl = new URL(urlValue);
    } catch {
      throw new BadRequestException(
        'Hãy nhập đường dẫn HTTP/HTTPS hoặc link Google Drive hợp lệ.',
      );
    }
    if (!['http:', 'https:'].includes(mediaUrl.protocol)) {
      throw new BadRequestException('Đường dẫn media phải dùng HTTP hoặc HTTPS.');
    }

    const response = await fetch(mediaUrl, { redirect: 'follow' });
    if (!response.ok) {
      throw new BadRequestException('Không thể tải tệp media từ đường dẫn đã nhập.');
    }
    const mimeType =
      response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ||
      '';
    const mediaType = mimeType.startsWith('image/')
      ? 'image'
      : mimeType.startsWith('video/')
        ? 'video'
        : mimeType.startsWith('audio/')
          ? 'audio'
          : null;
    if (!mediaType) {
      throw new BadRequestException('Đường dẫn không phải tệp hình ảnh, video hoặc âm thanh.');
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (!Number.isSafeInteger(buffer.byteLength) || buffer.byteLength < 1) {
      throw new BadRequestException('Tệp media tải xuống đang trống.');
    }
    if (buffer.byteLength > 100 * 1024 * 1024) {
      throw new BadRequestException('Tệp media không được vượt quá 100 MB.');
    }

    const extensionFromUrl = extname(mediaUrl.pathname).toLowerCase();
    const extensionMap: Record<string, string> = {
      '.jpg': '.jpg',
      '.jpeg': '.jpeg',
      '.png': '.png',
      '.gif': '.gif',
      '.webp': '.webp',
      '.bmp': '.bmp',
      '.svg': '.svg',
      '.avif': '.avif',
      '.mp4': '.mp4',
      '.mov': '.mov',
      '.avi': '.avi',
      '.mkv': '.mkv',
      '.webm': '.webm',
      '.mp3': '.mp3',
      '.wav': '.wav',
      '.m4a': '.m4a',
      '.aac': '.aac',
      '.ogg': '.ogg',
    };
    const extension =
      extensionMap[extensionFromUrl] ??
      (mediaType === 'image'
        ? '.jpg'
        : mediaType === 'video'
          ? '.mp4'
          : '.mp3');
    const temporaryPath = join(
      tmpdir(),
      `du-lich-media-${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`,
    );
    await writeFile(temporaryPath, buffer);
    try {
      let locationFolder: string | null = null;
      if (body.targetType && body.targetId !== undefined) {
        try {
          const targetType = this.readTargetType(body.targetType);
          const targetId = this.readPositiveInteger(body.targetId, 'Đối tượng');
          locationFolder = await this.getUploadFolder(targetType, targetId);
        } catch {
          locationFolder = null;
        }
      }
      const uploaded = await this.googleDriveStorage.uploadMedia(
        {
          path: temporaryPath,
          size: buffer.byteLength,
          mimetype: mimeType,
          originalname: `media-${id}${extension}`,
        },
        mediaType,
        locationFolder,
        `media-${id}`,
      );
      const uploadedFileId = googleDriveFileId(uploaded.secureUrl);
      if (!uploadedFileId) {
        throw new BadGatewayException(
          'Google Drive đã tải tệp lên nhưng không trả về mã để lưu bản cục bộ.',
        );
      }
      const localUrl =
        mediaType === 'image'
          ? null
          : await this.localMediaStorage.archiveUploadedFile(
              {
                path: temporaryPath,
                size: buffer.byteLength,
                mimetype: mimeType,
                originalname: `media-${id}${extension}`,
              },
              mediaType,
              uploadedFileId,
            );

      const result = await this.getPool().query<JsonRecord>(
        `UPDATE ${this.schema}."media"
         SET duong_dan_file = $1,
             duong_dan_local = $2,
             loai_media = $3,
             dinh_dang_file = $4,
             kich_thuoc_file = $5
         WHERE id = $6
         RETURNING *`,
        [
          uploaded.secureUrl,
          localUrl,
          uploaded.resourceType,
          uploaded.format,
          uploaded.bytes,
          id,
        ],
      );
      if (!result.rows[0]) {
        throw new NotFoundException('Không tìm thấy bản ghi media cần thay thế.');
      }
      return result.rows[0];
    } finally {
      await unlink(temporaryPath).catch(() => undefined);
    }
  }

  async replaceDriveMediaFile(
    idValue: string,
    filePath: string,
    expectedType: 'audio' | 'video',
  ): Promise<JsonRecord> {
    const id = this.readPositiveInteger(idValue, 'Mã media');
    const fileId = googleDriveFileId(filePath);
    if (!fileId) {
      throw new BadRequestException('Đường dẫn media Drive không hợp lệ.');
    }

    const mediaInfo = await this.googleDriveStorage.getMediaInfo(fileId);
    if (mediaInfo.mediaType !== expectedType) {
      throw new BadRequestException(
        `Tệp Drive mới không đúng loại ${expectedType}.`,
      );
    }
    const localUrl = await this.archiveDriveMedia(fileId, mediaInfo);

    const result = await this.getPool().query<JsonRecord>(
      `UPDATE ${this.schema}."media"
       SET duong_dan_file = $1,
           duong_dan_local = $2,
           loai_media = $3,
           dinh_dang_file = $4,
           kich_thuoc_file = $5
       WHERE id = $6
       RETURNING *`,
      [
        googleDriveProxyUrl(fileId),
        localUrl,
        mediaInfo.mediaType,
        mediaInfo.mimeType.split('/')[1] ?? null,
        mediaInfo.size,
        id,
      ],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Không tìm thấy bản ghi media cần sửa.');
    }
    return result.rows[0];
  }

  async delete(idValue: string): Promise<{ deleted: true }> {
    const id = this.readPositiveInteger(idValue, 'Mã media');
    const result = await this.getPool().query(
      `DELETE FROM ${this.schema}."media" WHERE id = $1 RETURNING id`,
      [id],
    );
    if (result.rowCount === 0) {
      throw new NotFoundException('Không tìm thấy bản ghi media cần xóa.');
    }
    return { deleted: true };
  }

  async deleteAllImages(): Promise<{ deleted: number }> {
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      await client.query(
        `DELETE FROM ${this.schema}."media_360_hotspots"
         WHERE source_media_id IN (
           SELECT id FROM ${this.schema}."media" WHERE loai_media = 'image'
         )
            OR target_media_id IN (
           SELECT id FROM ${this.schema}."media" WHERE loai_media = 'image'
         )`,
      );
      await client.query(
        `DELETE FROM ${this.schema}."media_feature_items"
         WHERE media_id IN (
           SELECT id FROM ${this.schema}."media" WHERE loai_media = 'image'
         )`,
      );
      await client.query(
        `DELETE FROM ${this.schema}."media_feature_settings"
         WHERE media_id IN (
           SELECT id FROM ${this.schema}."media" WHERE loai_media = 'image'
         )`,
      );
      const result = await client.query(
        `DELETE FROM ${this.schema}."media" WHERE loai_media = 'image'`,
      );
      await client.query('COMMIT');
      transactionStarted = false;
      return { deleted: result.rowCount ?? 0 };
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  private async getPublicImage(
    filePath: string | undefined,
    range: string | undefined,
    notFoundMessage: string,
  ): Promise<DriveMediaDownload> {
    const fileId = filePath ? googleDriveFileId(filePath) : null;
    if (!fileId) {
      throw new NotFoundException(notFoundMessage);
    }
    const media = await this.googleDriveStorage.downloadMedia(fileId, range);
    if (!media.mimeType.toLocaleLowerCase('en-US').startsWith('image/')) {
      media.stream.destroy();
      throw new NotFoundException(notFoundMessage);
    }
    return media;
  }

  private readMediaInput(body: JsonRecord): JsonRecord {
    const title = this.optionalString(body.tieu_de, 'Tiêu đề');
    const mediaType = this.optionalString(body.loai_media, 'Loại media');
    const filePath = this.optionalString(body.duong_dan_file, 'Đường dẫn tệp');
    if (!filePath) {
      throw new BadRequestException(
        'Hãy dán link tệp hoặc tải tệp lên để tạo đường dẫn media.',
      );
    }
    googleDriveFileId(filePath);

    const record: JsonRecord = {
      targetType: body.targetType,
      targetId: body.targetId,
      loai_media: mediaType,
      tieu_de: title,
      duong_dan_file: filePath,
      duong_dan_local: this.optionalString(
        body.duong_dan_local,
        'Đường dẫn media cục bộ',
      ),
      tieu_de_en: this.optionalString(body.tieu_de_en, 'English title'),
      mo_ta: this.optionalString(body.mo_ta, 'Mô tả'),
      mo_ta_en: this.optionalString(body.mo_ta_en, 'English description'),
      thumbnail: this.optionalString(body.thumbnail, 'Thumbnail'),
      thu_tu_hien_thi: this.optionalInteger(
        body.thu_tu_hien_thi,
        'Thứ tự hiển thị',
        0,
      ),
      file_3d: this.optionalString(body.file_3d, 'Tệp 3D'),
      so_diem_360: this.optionalInteger(body.so_diem_360, 'Số điểm 360', 0),
      anh_360:
        body.anh_360 === undefined ? false : this.readBoolean(body.anh_360),
      vi_do: this.readCoordinate(body.vi_do, 'Vĩ độ', -90, 90, true),
      kinh_do: this.readCoordinate(body.kinh_do, 'Kinh độ', -180, 180, true),
      dinh_dang_file: this.optionalString(body.dinh_dang_file, 'Định dạng tệp'),
      kich_thuoc_file: this.optionalInteger(
        body.kich_thuoc_file,
        'Kích thước tệp',
        null,
      ),
      trang_thai: this.readBoolean(body.trang_thai),
      nguoi_tao: this.optionalString(body.nguoi_tao, 'Người tạo'),
    };
    if (record.loai_media === 'image') {
      record.duong_dan_local = null;
    }
    if ((record.vi_do === null) !== (record.kinh_do === null)) {
      throw new BadRequestException('Hãy nhập cả kinh độ và vĩ độ của ảnh.');
    }
    if (
      record.loai_media !== 'image' &&
      (record.anh_360 || record.vi_do !== null || record.kinh_do !== null)
    ) {
      throw new BadRequestException(
        'Tọa độ và đánh dấu ảnh 360° chỉ áp dụng cho media loại ảnh.',
      );
    }
    return record;
  }

  private async normalizeDriveMedia(record: JsonRecord): Promise<void> {
    const filePath = record.duong_dan_file;
    if (typeof filePath !== 'string') return;

    const fileId = googleDriveFileId(filePath);
    if (!fileId) {
      if (
        record.loai_media !== 'image' &&
        filePath.startsWith('/media-files/')
      ) {
        record.duong_dan_local = filePath;
      }
      return;
    }

    const mediaInfo: DriveMediaInfo =
      await this.googleDriveStorage.getMediaInfo(fileId);
    const requestedType = record.loai_media;
    if (requestedType && requestedType !== mediaInfo.mediaType) {
      throw new BadRequestException(
        `Loại media đã chọn không khớp với tệp Drive (${mediaInfo.mediaType}).`,
      );
    }

    record.duong_dan_file = googleDriveProxyUrl(fileId);
    record.loai_media = mediaInfo.mediaType;
    record.dinh_dang_file ??= mediaInfo.mimeType.split('/')[1] ?? null;
    record.kich_thuoc_file ??= mediaInfo.size;
    record.duong_dan_local =
      mediaInfo.mediaType === 'image'
        ? null
        : await this.archiveDriveMedia(fileId, mediaInfo);
  }

  private async archiveDriveMedia(
    fileId: string,
    mediaInfo: DriveMediaInfo,
  ): Promise<string | null> {
    if (mediaInfo.mediaType === 'image') return null;
    const localUrl = this.localMediaStorage.driveLocalUrl(
      fileId,
      mediaInfo.mediaType,
      mediaInfo.mimeType,
    );
    if (
      await this.localMediaStorage.hasLocalFile(
        localUrl,
        mediaInfo.mediaType,
      )
    ) {
      return localUrl;
    }

    const download = await this.googleDriveStorage.downloadMedia(
      fileId,
      undefined,
      mediaInfo,
    );
    return this.localMediaStorage.archiveDriveStream(
      fileId,
      mediaInfo.mediaType,
      download.mimeType,
      download.stream,
    );
  }

  private readBody(input: unknown): JsonRecord {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu media không hợp lệ.');
    }
    return input as JsonRecord;
  }

  private async requireTarget(
    targetType: MediaTargetType,
    id: number,
  ): Promise<void> {
    const table =
      targetType === 'artifact'
        ? 'hien_vat'
        : targetType === 'festival'
          ? 'vhttdl_le_hoi'
          : targetType === 'cultural-event'
            ? 'vhttdl_su_kien_van_hoa'
            : 'thuc_the_diem_den';
    const levelFilter =
      targetType === 'destination'
        ? ` AND cap_do IN ('zone', 'sub-zone', 'point')`
        : '';
    const result = await this.getPool().query<{ id: number }>(
      `SELECT id FROM ${this.schema}.${this.quoteIdentifier(table)}
       WHERE id = $1${levelFilter}`,
      [id],
    );
    if (!result.rows[0]) {
      throw new NotFoundException('Không tìm thấy đối tượng cần gắn media.');
    }
  }

  private readTargetType(value: unknown): MediaTargetType {
    if (
      value !== 'destination' &&
      value !== 'artifact' &&
      value !== 'festival' &&
      value !== 'cultural-event'
    ) {
      throw new BadRequestException(
        'Hãy chọn khu/điểm du lịch, lễ hội, sự kiện văn hóa hoặc hiện vật.',
      );
    }
    return value;
  }

  private objectTypeFor(targetType: MediaTargetType): string {
    if (targetType === 'artifact') return 'hien_vat';
    if (targetType === 'festival') return 'vhttdl_le_hoi';
    if (targetType === 'cultural-event') return 'vhttdl_su_kien_van_hoa';
    return 'thuc_the_diem_den';
  }

  private readPositiveInteger(value: unknown, label: string): number {
    const number =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\d+$/u.test(value)
          ? Number(value)
          : Number.NaN;
    if (!Number.isSafeInteger(number) || number < 1) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return number;
  }

  private optionalString(value: unknown, label: string): string | null {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'string') {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return value.trim() || null;
  }

  private optionalInteger(
    value: unknown,
    label: string,
    defaultValue: number | null,
  ): number | null {
    if (value === undefined || value === null || value === '') {
      return defaultValue;
    }
    const number =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/u.test(value)
          ? Number(value)
          : Number.NaN;
    if (!Number.isSafeInteger(number) || number < 0) {
      throw new BadRequestException(`${label} phải là số nguyên không âm.`);
    }
    return number;
  }

  private readCoordinate(
    value: unknown,
    label: string,
    minimum: number,
    maximum: number,
    optional = false,
  ): number | null {
    if (optional && (value === undefined || value === null || value === '')) {
      return null;
    }
    const number =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
          ? Number(value)
          : Number.NaN;
    if (!Number.isFinite(number) || number < minimum || number > maximum) {
      throw new BadRequestException(
        `${label} phải nằm trong khoảng ${minimum} đến ${maximum}.`,
      );
    }
    return number;
  }

  private readBoolean(value: unknown): boolean {
    if (value === undefined || value === null || value === '') return true;
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    throw new BadRequestException('Trạng thái media không hợp lệ.');
  }

  private get schema(): string {
    return this.quoteIdentifier(
      this.configService.get<string>('TEST_DB_SCHEMA') || 'public',
    );
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD để quản lý media.',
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

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }

  private slugify(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/[Đđ]/gu, 'd')
      .toLocaleLowerCase('en-US')
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .slice(0, 120);
  }
}
