import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { SiteLanguage } from '../ngon-ngu/ngon-ngu-dich-vu.js';
import type {
  MapPlace,
  MapPlaceGroup,
  MapPlaceMedia,
  MapPlaceSectionMedia,
  MapPlaceSource,
} from './ban-do-dich-vu.js';

interface MapCatalogRow {
  id: string;
  source: MapPlaceSource;
  group: MapPlaceGroup;
  sourceLabel: string | null;
  code: string;
  name: string | null;
  parentName: string | null;
  category: string | null;
  level: string | null;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  summary: string | null;
  history: string | null;
  highlight: string | null;
  bestTime: string | null;
  seasonDescription: string | null;
  photoSpots: string | null;
  seasonalActivities: string | null;
  weatherNotes: string | null;
  active: boolean | null;
  imageUrl: string | null;
  images?: unknown;
  coverImages?: unknown;
  media: unknown;
  sectionImages?: unknown;
  sectionMedia?: unknown;
  entityContent: unknown;
}

function localizedLaoValue(
  alias: string,
  baseColumn: string,
  laoColumns: string[] = [
    `${baseColumn}_lo`,
    `${baseColumn}_lao`,
    `${baseColumn}_tieng_lao`,
  ],
): string {
  const rowJson = alias.endsWith('.localized_json')
    ? alias
    : `to_jsonb(${alias})`;
  const localizedValues = laoColumns.map(
    (column) => `NULLIF(${rowJson}->>'${column}', '')`,
  );
  return `COALESCE(${localizedValues.join(', ')})`;
}

function localizedLaoJson(
  alias: string,
  baseColumn: string,
  laoColumns: string[] = [
    `${baseColumn}_lo`,
    `${baseColumn}_lao`,
    `${baseColumn}_tieng_lao`,
  ],
): string {
  return `NULLIF(to_jsonb(${localizedLaoValue(alias, baseColumn, laoColumns)}), 'null'::jsonb)`;
}

export interface MapCatalogFailure {
  source: MapPlaceSource;
  label: string;
  group: MapPlaceGroup;
  message: string;
}

export interface MapCatalog {
  places: MapPlace[];
  failures: MapCatalogFailure[];
}

export interface MapDestinationImage {
  id: string;
  name: string | null;
  imageUrl: string | null;
}

export interface MapCoordinates {
  lat: number;
  lng: number;
  displayName: string;
}

export interface MapPlaceArtifact {
  code: string;
  name: string;
  latitude: string | null;
  longitude: string | null;
  areaName: string | null;
  category: string | null;
  period: string | null;
  material: string | null;
  size: string | null;
  condition: string | null;
  location: string | null;
  description: string | null;
  historicalValue: string | null;
  culturalValue: string | null;
  artisticValue: string | null;
  relatedFigures: string | null;
  relatedEvents: string | null;
  conservation: string | null;
  photoPermission: string | null;
  displayPermission: string | null;
  dataSource: string | null;
  confidence: string | null;
  imageUrl: string | null;
  imageCaption: string | null;
  imageAttribution: string | null;
  images: MapPlaceRecordImage[];
}

export interface MapPlaceRecordImage {
  url: string;
  caption: string | null;
  attribution: string | null;
}

export interface MapPlaceAmenity {
  code: string;
  name: string;
  latitude: string | null;
  longitude: string | null;
  areaName: string | null;
  category: string | null;
  location: string | null;
  status: string | null;
  hours: string | null;
  free: string | null;
  price: string | null;
  capacity: string | null;
  accessibility: string | null;
  operator: string | null;
  phone: string | null;
  notes: string | null;
  equipment: string | null;
  qualityStandard: string | null;
  technicalDetails: string | null;
  paymentMethods: string | null;
  signage: string | null;
  specialNotes: string | null;
  dataSource: string | null;
  confidence: string | null;
  imageUrl: string | null;
  imageCaption: string | null;
  imageAttribution: string | null;
  images: MapPlaceRecordImage[];
}

export interface MapPlaceFigure {
  code: string;
  name: string;
  nameEn: string | null;
  areaName: string | null;
  birthName: string | null;
  alternateNames: string | null;
  role: string | null;
  title: string | null;
  period: string | null;
  birthDate: string | null;
  deathDate: string | null;
  hometown: string | null;
  birthplace: string | null;
  burialPlace: string | null;
  biography: string | null;
  achievements: string | null;
  regionalContribution: string | null;
  thought: string | null;
  works: string | null;
  family: string | null;
  memorialSites: string | null;
  dataSource: string | null;
  confidence: string | null;
  imageUrl: string | null;
  imageCaption: string | null;
  imageAttribution: string | null;
  images: MapPlaceRecordImage[];
}

export interface MapPlaceRecords {
  artifacts: MapPlaceArtifact[];
  amenities: MapPlaceAmenity[];
  figures: MapPlaceFigure[];
}

interface MapPlaceRecordsRow extends MapPlaceRecords {
  placeFound: boolean;
}

@Injectable()
export class MapCatalogService implements OnModuleDestroy {
  private static readonly CATALOG_CACHE_TTL_MS = 30_000;
  private static readonly IMAGES_CACHE_TTL_MS = 60_000;
  private pool: Pool | undefined;
  private readonly knownPlaces = new Map<string, MapPlace>();
  private readonly geocodeCache = new Map<string, Promise<MapCoordinates>>();
  private readonly catalogCache = new Map<
    SiteLanguage,
    { data: MapCatalog; expiresAt: number }
  >();
  private readonly catalogInFlight = new Map<
    SiteLanguage,
    Promise<MapCatalog>
  >();
  private destinationImagesCache:
    | { data: MapDestinationImage[]; expiresAt: number }
    | undefined;
  private destinationImagesInFlight:
    | Promise<MapDestinationImage[]>
    | undefined;
  private geocodeQueue: Promise<void> = Promise.resolve();
  private lastGeocodeAt = 0;

  constructor(private readonly configService: ConfigService) {}

  private shouldUseResponseCache(): boolean {
    return !process.env.VITEST && process.env.NODE_ENV !== 'test';
  }

  invalidateCache(): void {
    this.catalogCache.clear();
    this.destinationImagesCache = undefined;
  }

  async getDestinationImages(): Promise<MapDestinationImage[]> {
    if (this.shouldUseResponseCache()) {
      const now = Date.now();
      if (
        this.destinationImagesCache &&
        this.destinationImagesCache.expiresAt > now
      ) {
        return this.destinationImagesCache.data;
      }
      if (this.destinationImagesInFlight) {
        return this.destinationImagesInFlight;
      }
      const pending = this.fetchDestinationImages()
        .then((data) => {
          this.destinationImagesCache = {
            data,
            expiresAt: Date.now() + MapCatalogService.IMAGES_CACHE_TTL_MS,
          };
          return data;
        })
        .finally(() => {
          this.destinationImagesInFlight = undefined;
        });
      this.destinationImagesInFlight = pending;
      return pending;
    }
    return this.fetchDestinationImages();
  }

  private async fetchDestinationImages(): Promise<MapDestinationImage[]> {
    const result = await this.getPool().query<MapDestinationImage>(
      `SELECT
         e.id::text AS id,
         e.ten_tieng_viet AS name,
         COALESCE(cover.duong_dan_file, e.logo) AS "imageUrl"
       FROM ${this.qualifiedTable('thuc_the_diem_den')} e
       LEFT JOIN LATERAL (
         SELECT CASE WHEN m.anh_360 IS TRUE
                   THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                   ELSE COALESCE(
                     NULLIF(BTRIM(m.duong_dan_file), ''),
                     NULLIF(BTRIM(m.thumbnail), '')
                   )
                 END AS duong_dan_file
         FROM ${this.qualifiedTable('media')} m
         WHERE m.ma_thuc_the IN (e.id::text, e.ma_thuc_the)
           AND m.doi_tuong_loai = 'thuc_the_diem_den'
           AND m.loai_media = 'image'
           AND COALESCE(m.trang_thai, TRUE)
           AND COALESCE(m.tieu_de, '') !~ '^\\[detail-section:[a-z0-9_-]+\\]'
           AND COALESCE(
             NULLIF(BTRIM(m.duong_dan_file), ''),
             NULLIF(BTRIM(m.thumbnail), '')
           ) IS NOT NULL
         ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
         LIMIT 1
       ) cover ON TRUE
       WHERE COALESCE(e.trang_thai, TRUE)
       ORDER BY e.thu_tu_hien_thi NULLS LAST, e.id`,
    );

    return result.rows.map((row) => {
      const imageUrl = this.safeImageUrl(row.imageUrl);
      return {
        ...row,
        imageUrl:
          imageUrl?.startsWith('/api/public/media/drive/') &&
          /^\d+$/u.test(row.id)
            ? `/api/public/destinations/${encodeURIComponent(row.id)}/image`
            : imageUrl,
      };
    });
  }

  async getCatalog(language: SiteLanguage = 'vi'): Promise<MapCatalog> {
    if (this.shouldUseResponseCache()) {
      const now = Date.now();
      const cached = this.catalogCache.get(language);
      if (cached && cached.expiresAt > now) {
        return cached.data;
      }
      const inFlight = this.catalogInFlight.get(language);
      if (inFlight) {
        return inFlight;
      }
      const pending = this.fetchCatalog(language)
        .then((data) => {
          this.catalogCache.set(language, {
            data,
            expiresAt: Date.now() + MapCatalogService.CATALOG_CACHE_TTL_MS,
          });
          return data;
        })
        .finally(() => {
          this.catalogInFlight.delete(language);
        });
      this.catalogInFlight.set(language, pending);
      return pending;
    }
    return this.fetchCatalog(language);
  }

  private async fetchCatalog(
    language: SiteLanguage = 'vi',
  ): Promise<MapCatalog> {
    const result = await this.getPool().query<MapCatalogRow>(
      `WITH destination_rows AS MATERIALIZED (
         SELECT destination.*, to_jsonb(destination) AS localized_json
         FROM ${this.qualifiedTable('thuc_the_diem_den')} destination
       )
       SELECT catalog.*
       FROM (
         SELECT
           e.id::text AS id,
           'database'::text AS source,
           'destinations'::text AS "group",
           CASE WHEN $1::text = 'en' THEN 'Project database'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'CSDL dự án' END::text AS "sourceLabel",
           e.thu_tu_hien_thi AS "sortOrder",
           e.ma_thuc_the AS code,
           CASE WHEN $1::text = 'en'
                THEN COALESCE(NULLIF(e.localized_json->>'ten_tieng_viet_en', ''), NULLIF(e.ten_tieng_anh, ''))
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('e.localized_json', 'ten_tieng_viet', ['ten_tieng_lao', 'ten_tieng_viet_lo', 'ten_tieng_viet_lao'])}
                ELSE e.ten_tieng_viet
           END AS name,
           CASE WHEN $1::text = 'en' THEN parent.localized_json->>'ten_tieng_viet_en'
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('parent.localized_json', 'ten_tieng_viet', ['ten_tieng_lao', 'ten_tieng_viet_lo', 'ten_tieng_viet_lao'])}
                ELSE parent.ten_tieng_viet END AS "parentName",
           CASE WHEN $1::text = 'en' THEN e.localized_json->>'loai_thuc_the_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e.localized_json', 'loai_thuc_the')}
                ELSE e.loai_thuc_the END AS category,
           CASE WHEN $1::text = 'en' THEN e.localized_json->>'cap_do_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e.localized_json', 'cap_do')}
                ELSE e.cap_do END AS level,
           CASE WHEN $1::text = 'en' THEN e.localized_json->>'dia_chi_hien_hanh_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e.localized_json', 'dia_chi_hien_hanh')}
                ELSE e.dia_chi_hien_hanh END AS address,
           e.vi_do::text AS latitude,
           e.kinh_do::text AS longitude,
           CASE WHEN $1::text = 'en' THEN e.localized_json->>'mo_ta_chung_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e.localized_json', 'mo_ta_chung')}
                ELSE e.mo_ta_chung END AS summary,
           CASE WHEN $1::text = 'en' THEN e.localized_json->>'lich_su_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e.localized_json', 'lich_su')}
                ELSE e.lich_su END AS history,
           CASE WHEN $1::text = 'en' THEN e.localized_json->>'gia_tri_noi_bat_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e.localized_json', 'gia_tri_noi_bat')}
                ELSE e.gia_tri_noi_bat END AS highlight,
           CASE WHEN $1::text = 'en'
                THEN COALESCE(NULLIF(e.localized_json->>'thoi_diem_tham_quan_dep_nhat_en', ''), e.thoi_diem_tham_quan_dep_nhat)
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('e.localized_json', 'thoi_diem_tham_quan_dep_nhat')}
                ELSE e.thoi_diem_tham_quan_dep_nhat END AS "bestTime",
           CASE WHEN $1::text = 'en'
                THEN COALESCE(
                  NULLIF(e.localized_json->>'mo_ta_thoi_diem_tham_quan_en', ''),
                  e.localized_json->>'mo_ta_thoi_diem_tham_quan'
                )
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('e.localized_json', 'mo_ta_thoi_diem_tham_quan')}
                ELSE e.localized_json->>'mo_ta_thoi_diem_tham_quan'
           END AS "seasonDescription",
           CASE WHEN $1::text = 'en'
                THEN COALESCE(
                  NULLIF(e.localized_json->>'diem_chup_anh_dep_en', ''),
                  e.localized_json->>'diem_chup_anh_dep'
                )
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('e.localized_json', 'diem_chup_anh_dep')}
                ELSE e.localized_json->>'diem_chup_anh_dep'
           END AS "photoSpots",
           CASE WHEN $1::text = 'en'
                THEN COALESCE(
                  NULLIF(e.localized_json->>'hoat_dong_theo_mua_en', ''),
                  e.localized_json->>'hoat_dong_theo_mua'
                )
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('e.localized_json', 'hoat_dong_theo_mua')}
                ELSE e.localized_json->>'hoat_dong_theo_mua'
           END AS "seasonalActivities",
           CASE WHEN $1::text = 'en'
                THEN COALESCE(
                  NULLIF(e.localized_json->>'luu_y_thoi_tiet_en', ''),
                  e.localized_json->>'luu_y_thoi_tiet'
                )
                WHEN $1::text = 'lo'
                THEN ${localizedLaoValue('e.localized_json', 'luu_y_thoi_tiet')}
                ELSE e.localized_json->>'luu_y_thoi_tiet'
           END AS "weatherNotes",
           e.trang_thai AS active,
           COALESCE(cover.duong_dan_file, e.logo) AS "imageUrl",
           COALESCE(image_gallery.items, '[]'::jsonb) AS images,
           COALESCE(cover_gallery.items, '[]'::jsonb) AS "coverImages",
           COALESCE(related_media.items, '[]'::jsonb) AS media,
           COALESCE(section_media.items, '[]'::jsonb) AS "sectionMedia",
           COALESCE(detail_sections.sections,
           jsonb_build_object(
                 'mo_ta_chung', CASE WHEN $1::text = 'en' THEN e.localized_json->'mo_ta_chung_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'mo_ta_chung')} ELSE e.localized_json->'mo_ta_chung' END,
                 'lich_su', CASE WHEN $1::text = 'en' THEN e.localized_json->'lich_su_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'lich_su')} ELSE e.localized_json->'lich_su' END,
                 'y_nghia_lich_su', CASE WHEN $1::text = 'en' THEN e.localized_json->'y_nghia_lich_su_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'y_nghia_lich_su')} ELSE e.localized_json->'y_nghia_lich_su' END,
                 'gia_tri_noi_bat', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_noi_bat_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_noi_bat')} ELSE e.localized_json->'gia_tri_noi_bat' END,
                 'truyen_thuyet', CASE WHEN $1::text = 'en' THEN e.localized_json->'truyen_thuyet_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'truyen_thuyet')} ELSE e.localized_json->'truyen_thuyet' END,
                 'cau_chuyen_tom_tat', CASE WHEN $1::text = 'en' THEN COALESCE(e.localized_json->'truyen_thuyet_en', e.localized_json->'cau_chuyen_ke_en') WHEN $1::text = 'lo' THEN COALESCE(${localizedLaoJson('e.localized_json', 'truyen_thuyet')}, ${localizedLaoJson('e.localized_json', 'cau_chuyen_ke')}) ELSE COALESCE(e.localized_json->'truyen_thuyet', e.localized_json->'cau_chuyen_ke') END,
                 'gia_tri_kien_truc', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_kien_truc_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_kien_truc')} ELSE e.localized_json->'gia_tri_kien_truc' END,
                 'dac_diem_kien_truc', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_kien_truc_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_kien_truc')} ELSE e.localized_json->'gia_tri_kien_truc' END,
                 'gia_tri_canh_quan', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_canh_quan_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_canh_quan')} ELSE e.localized_json->'gia_tri_canh_quan' END,
                 'dac_diem_canh_quan', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_canh_quan_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_canh_quan')} ELSE e.localized_json->'gia_tri_canh_quan' END,
                 'dac_diem_sinh_thai', CASE WHEN $1::text = 'en' THEN COALESCE(e.localized_json->'dac_diem_sinh_thai_en', e.localized_json->'gia_tri_canh_quan_en') WHEN $1::text = 'lo' THEN COALESCE(${localizedLaoJson('e.localized_json', 'dac_diem_sinh_thai')}, ${localizedLaoJson('e.localized_json', 'gia_tri_canh_quan')}) ELSE COALESCE(e.localized_json->'dac_diem_sinh_thai', e.localized_json->'gia_tri_canh_quan') END,
                 'gia_tri_giao_duc', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_giao_duc_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_giao_duc')} ELSE e.localized_json->'gia_tri_giao_duc' END,
                 'gia_tri_du_lich', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_du_lich_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_du_lich')} ELSE e.localized_json->'gia_tri_du_lich' END,
                 'gia_tri_tam_linh', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_tri_tam_linh_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_tri_tam_linh')} ELSE e.localized_json->'gia_tri_tam_linh' END,
                 'noi_dung_thuyet_minh', CASE WHEN $1::text = 'en' THEN e.localized_json->'noi_dung_thuyet_minh_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'noi_dung_thuyet_minh')} ELSE e.localized_json->'noi_dung_thuyet_minh' END,
                 'mo_ta_chi_tiet', CASE WHEN $1::text = 'en' THEN COALESCE(e.localized_json->'mo_ta_chi_tiet_en', e.localized_json->'mo_ta_chung_en', e.localized_json->'lich_su_en') WHEN $1::text = 'lo' THEN COALESCE(${localizedLaoJson('e.localized_json', 'mo_ta_chi_tiet')}, ${localizedLaoJson('e.localized_json', 'mo_ta_chung')}, ${localizedLaoJson('e.localized_json', 'lich_su')}) ELSE COALESCE(e.localized_json->'mo_ta_chi_tiet', e.localized_json->'mo_ta_chung', e.localized_json->'lich_su') END,
                 'danh_sach_faq', CASE WHEN $1::text = 'en'
                   THEN e.localized_json->'danh_sach_faq_en'
                   WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'danh_sach_faq')}
                   ELSE e.localized_json->'danh_sach_faq'
                 END,
                 'thoi_gian_mo_cua', CASE WHEN $1::text = 'en' THEN e.localized_json->'thoi_gian_mo_cua_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'thoi_gian_mo_cua')} ELSE e.localized_json->'thoi_gian_mo_cua' END,
                 'gia_ve_rieng', CASE WHEN $1::text = 'en' THEN e.localized_json->'gia_ve_rieng_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'gia_ve_rieng')} ELSE e.localized_json->'gia_ve_rieng' END,
                 'thoi_gian_tham_quan_tb', CASE WHEN $1::text = 'en' THEN e.localized_json->'thoi_gian_tham_quan_tb_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'thoi_gian_tham_quan_tb')} ELSE e.localized_json->'thoi_gian_tham_quan_tb' END,
                 'suc_chua', CASE WHEN $1::text = 'en' THEN e.localized_json->'suc_chua_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'suc_chua')} ELSE e.localized_json->'suc_chua' END,
                 'doi_tuong_khach_phu_hop', CASE WHEN $1::text = 'en' THEN e.localized_json->'doi_tuong_khach_phu_hop_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'doi_tuong_khach_phu_hop')} ELSE e.localized_json->'doi_tuong_khach_phu_hop' END,
                 'tiep_can_khuyet_tat', CASE WHEN $1::text = 'en' THEN e.localized_json->'tiep_can_khuyet_tat_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'tiep_can_khuyet_tat')} ELSE e.localized_json->'tiep_can_khuyet_tat' END,
                 'luu_y_an_toan', CASE WHEN $1::text = 'en' THEN e.localized_json->'luu_y_an_toan_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'luu_y_an_toan')} ELSE e.localized_json->'luu_y_an_toan' END,
                 'khuyen_cao', CASE WHEN $1::text = 'en' THEN e.localized_json->'khuyen_cao_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'khuyen_cao')} ELSE e.localized_json->'khuyen_cao' END,
                 'diem_check_in', CASE WHEN $1::text = 'en' THEN e.localized_json->'diem_check_in_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'diem_check_in')} ELSE e.localized_json->'diem_check_in' END,
                 'thoi_diem_tham_quan_dep_nhat', CASE WHEN $1::text = 'en' THEN e.localized_json->'thoi_diem_tham_quan_dep_nhat_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'thoi_diem_tham_quan_dep_nhat')} ELSE e.localized_json->'thoi_diem_tham_quan_dep_nhat' END,
                 'cau_chuyen_ke', CASE WHEN $1::text = 'en' THEN e.localized_json->'cau_chuyen_ke_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('e.localized_json', 'cau_chuyen_ke')} ELSE e.localized_json->'cau_chuyen_ke' END
             )) AS "entityContent"
         FROM destination_rows e
         LEFT JOIN destination_rows parent
           ON parent.ma_thuc_the = e.ma_cha
         LEFT JOIN LATERAL (
           SELECT jsonb_object_agg(
                    d.ma_muc,
                    CASE WHEN $1::text = 'en' THEN to_jsonb(d)->>'noi_dung_en'
                         WHEN $1::text = 'lo' THEN ${localizedLaoValue('d', 'noi_dung')}
                         ELSE d.noi_dung END
                  ) AS sections
           FROM ${this.qualifiedTable('noi_dung_chi_tiet')} d
           WHERE d.loai_thuc_the = 'thuc_the_diem_den'
             AND d.ma_thuc_the = e.ma_thuc_the
             AND d.trang_thai
         ) detail_sections ON TRUE
         LEFT JOIN LATERAL (
           SELECT jsonb_agg(
                    CASE WHEN m.anh_360 IS TRUE
                      THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                      ELSE COALESCE(
                        NULLIF(BTRIM(m.duong_dan_file), ''),
                        NULLIF(BTRIM(m.thumbnail), '')
                      )
                    END
                    ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  ) AS items
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the IN (e.id::text, e.ma_thuc_the)
             AND m.doi_tuong_loai = 'thuc_the_diem_den'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
             AND COALESCE(
               NULLIF(BTRIM(m.duong_dan_file), ''),
               NULLIF(BTRIM(m.thumbnail), '')
             ) IS NOT NULL
             AND COALESCE(m.tieu_de, '') !~ '^\\[detail-section:[a-z0-9_-]+\\]'
         ) image_gallery ON TRUE
         LEFT JOIN LATERAL (
           SELECT jsonb_agg(
                    CASE WHEN m.anh_360 IS TRUE
                      THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                      ELSE COALESCE(
                        NULLIF(BTRIM(m.duong_dan_file), ''),
                        NULLIF(BTRIM(m.thumbnail), '')
                      )
                    END
                    ORDER BY item.display_order, m.id
                  ) AS items
           FROM ${this.qualifiedTable('media_feature_items')} item
           JOIN ${this.qualifiedTable('media')} m ON m.id = item.media_id
           WHERE item.setting_key = 'destination-cover:' || e.id::text
             AND m.ma_thuc_the IN (e.id::text, e.ma_thuc_the)
             AND m.doi_tuong_loai = 'thuc_the_diem_den'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
             AND COALESCE(m.tieu_de, '') !~ '^\\[detail-section:[a-z0-9_-]+'
             AND COALESCE(
               NULLIF(BTRIM(m.duong_dan_file), ''),
               NULLIF(BTRIM(m.thumbnail), '')
             ) IS NOT NULL
         ) cover_gallery ON TRUE
         LEFT JOIN LATERAL (
           SELECT CASE WHEN m.anh_360 IS TRUE
                     THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                     ELSE COALESCE(
                       NULLIF(BTRIM(m.duong_dan_file), ''),
                       NULLIF(BTRIM(m.thumbnail), '')
                     )
                   END AS duong_dan_file
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the IN (e.id::text, e.ma_thuc_the)
             AND m.doi_tuong_loai = 'thuc_the_diem_den'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
             AND COALESCE(m.tieu_de, '') !~ '^\\[detail-section:[a-z0-9_-]+\\]'
           ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
           LIMIT 1
         ) cover ON TRUE
         LEFT JOIN LATERAL (
           SELECT jsonb_agg(
                    jsonb_build_object(
                      'id', m.id::text,
                      'type', m.loai_media,
                      'title', CASE WHEN $1::text = 'en' THEN to_jsonb(m)->>'tieu_de_en'
                                    WHEN $1::text = 'lo' THEN ${localizedLaoValue('m', 'tieu_de')}
                                    ELSE m.tieu_de END,
                      'url', m.duong_dan_file,
                      'thumbnail', m.thumbnail
                    ) ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  ) AS items
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the IN (e.id::text, e.ma_thuc_the)
             AND m.doi_tuong_loai = 'thuc_the_diem_den'
             AND m.loai_media IN ('audio', 'video')
             AND COALESCE(m.trang_thai, TRUE)
         ) related_media ON TRUE
         LEFT JOIN LATERAL (
           SELECT jsonb_agg(
                    jsonb_build_object(
                      'id', m.id::text,
                      'type', m.loai_media,
                      'sectionKey', substring(
                        m.tieu_de from '^\\[detail-section:([a-z0-9_-]+)'
                      ),
                      'paragraphIndex', COALESCE(
                        NULLIF(
                          substring(m.tieu_de from ':p([0-9]+)\\]'),
                          ''
                        )::integer,
                        0
                      ),
                      'url', m.duong_dan_file,
                      'thumbnail', m.thumbnail
                    ) ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  ) AS items
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the IN (e.id::text, e.ma_thuc_the)
             AND m.doi_tuong_loai = 'thuc_the_diem_den'
             AND m.loai_media IN ('image', 'video')
             AND COALESCE(m.anh_360, FALSE) IS FALSE
             AND COALESCE(m.trang_thai, TRUE)
             AND NULLIF(BTRIM(m.duong_dan_file), '') IS NOT NULL
             AND m.tieu_de ~ '^\\[detail-section:[a-z0-9_-]+(:p[0-9]+)?\\]'
         ) section_media ON TRUE
         WHERE COALESCE(e.trang_thai, TRUE)

         UNION ALL

         SELECT
           concat('festival:', h.nguon_api, ':', h.id)::text AS id,
           'festivals'::text AS source,
           'events'::text AS "group",
           CASE WHEN $1::text = 'en' THEN 'Nghe An festivals'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'Lễ hội Nghệ An' END::text AS "sourceLabel",
           NULL::integer AS "sortOrder",
           COALESCE(h.ma_thuc_the_nguon, 'API-VHTTDL-LH-' || h.id::text) AS code,
           CASE WHEN $1::text = 'en' THEN to_jsonb(h)->>'ten_le_hoi_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('h', 'ten_le_hoi')}
                ELSE h.ten_le_hoi END AS name,
           NULL::text AS "parentName",
           CASE WHEN $1::text = 'en' THEN 'Festival'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'Lễ hội' END::text AS category,
           CASE WHEN $1::text = 'en' THEN 'Festival record'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'Hồ sơ lễ hội' END::text AS level,
           CASE WHEN $1::text = 'en'
                THEN COALESCE(to_jsonb(h)->>'dia_diem_en', to_jsonb(h)->>'ten_xa_phuong_en')
                WHEN $1::text = 'lo'
                THEN COALESCE(${localizedLaoValue('h', 'dia_diem')}, ${localizedLaoValue('h', 'ten_xa_phuong')})
                ELSE COALESCE(h.dia_diem, h.ten_xa_phuong)
           END::text AS address,
           h.vi_do::text AS latitude,
           h.kinh_do::text AS longitude,
           CASE WHEN $1::text = 'en' THEN to_jsonb(h)->>'noi_dung_chinh_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('h', 'noi_dung_chinh')}
                ELSE h.noi_dung_chinh END AS summary,
           NULL::text AS history,
           NULL::text AS highlight,
           NULL::text AS "bestTime",
           NULL::text AS "seasonDescription",
           NULL::text AS "photoSpots",
           NULL::text AS "seasonalActivities",
           NULL::text AS "weatherNotes",
           TRUE AS active,
           COALESCE(cover.duong_dan_file, h.logo) AS "imageUrl",
           '[]'::jsonb AS images,
           '[]'::jsonb AS "coverImages",
           COALESCE(related_media.items, '[]'::jsonb) AS media,
           '[]'::jsonb AS "sectionMedia",
           COALESCE(detail_sections.sections, jsonb_build_object(
             'noi_dung_chinh', CASE WHEN $1::text = 'en' THEN to_jsonb(h)->>'noi_dung_chinh_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('h', 'noi_dung_chinh')} ELSE h.noi_dung_chinh END,
             'dia_diem', CASE WHEN $1::text = 'en' THEN to_jsonb(h)->>'dia_diem_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('h', 'dia_diem')} ELSE h.dia_diem END,
             'ten_xa_phuong', CASE WHEN $1::text = 'en' THEN to_jsonb(h)->>'ten_xa_phuong_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('h', 'ten_xa_phuong')} ELSE h.ten_xa_phuong END,
             'quy_mo', CASE WHEN $1::text = 'en' THEN to_jsonb(h)->'quy_mo_en' WHEN $1::text = 'lo' THEN ${localizedLaoJson('h', 'quy_mo')} ELSE to_jsonb(h)->'quy_mo' END,
             'tu_ngay', to_char(h.tu_ngay, 'DD/MM/YYYY'),
             'den_ngay', to_char(h.den_ngay, 'DD/MM/YYYY')
           )) AS "entityContent"
         FROM ${this.qualifiedTable('vhttdl_le_hoi')} h
         LEFT JOIN LATERAL (
           SELECT jsonb_object_agg(
                    d.ma_muc,
                    CASE WHEN $1::text = 'en' THEN to_jsonb(d)->>'noi_dung_en'
                         WHEN $1::text = 'lo' THEN ${localizedLaoValue('d', 'noi_dung')}
                         ELSE d.noi_dung END
                  ) AS sections
           FROM ${this.qualifiedTable('noi_dung_chi_tiet')} d
           WHERE d.loai_thuc_the = 'vhttdl_le_hoi'
             AND d.ma_thuc_the = h.id::text
             AND d.trang_thai
         ) detail_sections ON TRUE
         LEFT JOIN LATERAL (
           SELECT CASE WHEN m.anh_360 IS TRUE
                     THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                     ELSE COALESCE(
                       NULLIF(BTRIM(m.duong_dan_file), ''),
                       NULLIF(BTRIM(m.thumbnail), '')
                     )
                   END AS duong_dan_file
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the = h.id::text
             AND m.doi_tuong_loai = 'vhttdl_le_hoi'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
           ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
           LIMIT 1
         ) cover ON TRUE
         LEFT JOIN LATERAL (
           SELECT jsonb_agg(
                    jsonb_build_object(
                      'type', m.loai_media,
                      'title', CASE WHEN $1::text = 'en' THEN to_jsonb(m)->>'tieu_de_en'
                                    WHEN $1::text = 'lo' THEN ${localizedLaoValue('m', 'tieu_de')}
                                    ELSE m.tieu_de END,
                      'url', m.duong_dan_file,
                      'thumbnail', m.thumbnail
                    ) ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  ) AS items
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the = h.id::text
             AND m.doi_tuong_loai = 'vhttdl_le_hoi'
             AND m.loai_media IN ('audio', 'video')
             AND COALESCE(m.trang_thai, TRUE)
         ) related_media ON TRUE

         UNION ALL

         SELECT
           concat('cultural-event:', e.id)::text AS id,
           'cultural-events'::text AS source,
           'events'::text AS "group",
           CASE WHEN $1::text = 'en' THEN 'Nghe An cultural events'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'Sự kiện văn hóa Nghệ An' END::text AS "sourceLabel",
           NULL::integer AS "sortOrder",
           'API-VHTTDL-SK-' || e.id::text AS code,
           CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'ten_su_kien_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'ten_su_kien')}
                ELSE e.ten_su_kien END AS name,
           NULL::text AS "parentName",
           CASE WHEN $1::text = 'en' THEN 'Cultural event'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'Sự kiện văn hóa' END::text AS category,
           CASE WHEN $1::text = 'en' THEN 'Event record'
                WHEN $1::text = 'lo' THEN NULL::text
                ELSE 'Hồ sơ sự kiện' END::text AS level,
           CASE WHEN $1::text = 'en'
                THEN COALESCE(to_jsonb(e)->>'dia_diem_en', to_jsonb(e)->>'ten_xa_phuong_en')
                WHEN $1::text = 'lo'
                THEN COALESCE(${localizedLaoValue('e', 'dia_diem')}, ${localizedLaoValue('e', 'ten_xa_phuong')})
                ELSE COALESCE(e.dia_diem, e.ten_xa_phuong)
           END::text AS address,
           e.vi_do::text AS latitude,
           e.kinh_do::text AS longitude,
           CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'noi_dung_en'
                WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'noi_dung')}
                ELSE e.noi_dung END AS summary,
           NULL::text AS history,
           NULL::text AS highlight,
           NULL::text AS "bestTime",
           NULL::text AS "seasonDescription",
           NULL::text AS "photoSpots",
           NULL::text AS "seasonalActivities",
           NULL::text AS "weatherNotes",
           TRUE AS active,
           COALESCE(cover.duong_dan_file, e.logo) AS "imageUrl",
           '[]'::jsonb AS images,
           '[]'::jsonb AS "coverImages",
           COALESCE(related_media.items, '[]'::jsonb) AS media,
           '[]'::jsonb AS "sectionMedia",
           COALESCE(detail_sections.sections, jsonb_build_object(
             'lich_su_hinh_thanh', CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'noi_dung_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'noi_dung')} ELSE e.noi_dung END,
             'mo_ta_chi_tiet', CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'noi_dung_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'noi_dung')} ELSE e.noi_dung END,
             'noi_dung_chinh', CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'noi_dung_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'noi_dung')} ELSE e.noi_dung END,
             'dia_diem', CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'dia_diem_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'dia_diem')} ELSE e.dia_diem END,
             'ten_xa_phuong', CASE WHEN $1::text = 'en' THEN to_jsonb(e)->>'ten_xa_phuong_en' WHEN $1::text = 'lo' THEN ${localizedLaoValue('e', 'ten_xa_phuong')} ELSE e.ten_xa_phuong END,
             'tu_ngay', to_char(e.tu_ngay, 'DD/MM/YYYY'),
             'den_ngay', to_char(e.den_ngay, 'DD/MM/YYYY')
           )) AS "entityContent"
         FROM ${this.qualifiedTable('vhttdl_su_kien_van_hoa')} e
         LEFT JOIN LATERAL (
           SELECT jsonb_object_agg(
                    d.ma_muc,
                    CASE WHEN $1::text = 'en' THEN to_jsonb(d)->>'noi_dung_en'
                         WHEN $1::text = 'lo' THEN ${localizedLaoValue('d', 'noi_dung')}
                         ELSE d.noi_dung END
                  ) AS sections
           FROM ${this.qualifiedTable('noi_dung_chi_tiet')} d
           WHERE d.loai_thuc_the = 'vhttdl_su_kien_van_hoa'
             AND d.ma_thuc_the = e.id::text
             AND d.trang_thai
         ) detail_sections ON TRUE
         LEFT JOIN LATERAL (
           SELECT CASE WHEN m.anh_360 IS TRUE
                     THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                     ELSE COALESCE(m.thumbnail, m.duong_dan_file)
                   END AS duong_dan_file
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the = e.id::text
             AND m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
           ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
           LIMIT 1
         ) cover ON TRUE
         LEFT JOIN LATERAL (
           SELECT jsonb_agg(
                    jsonb_build_object(
                      'type', m.loai_media,
                      'title', CASE WHEN $1::text = 'en' THEN to_jsonb(m)->>'tieu_de_en'
                                    WHEN $1::text = 'lo' THEN ${localizedLaoValue('m', 'tieu_de')}
                                    ELSE m.tieu_de END,
                      'url', m.duong_dan_file,
                      'thumbnail', m.thumbnail
                    ) ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  ) AS items
           FROM ${this.qualifiedTable('media')} m
           WHERE m.ma_thuc_the = e.id::text
             AND m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'
             AND m.loai_media IN ('audio', 'video')
             AND COALESCE(m.trang_thai, TRUE)
         ) related_media ON TRUE
       ) catalog
       ORDER BY CASE WHEN catalog.id ~ '^[0-9]+$' THEN catalog.id::numeric ELSE 0 END DESC,
                catalog."group",
                catalog."sortOrder" NULLS LAST, catalog.name`,
      [language],
    );
    const places = result.rows.map((row) => this.mapCatalogRow(row, language));

    this.knownPlaces.clear();
    places.forEach((place) => this.knownPlaces.set(place.id, place));
    return { places, failures: [] };
  }

  async getPlaceRecords(
    id: string | undefined,
    language: SiteLanguage = 'vi',
  ): Promise<MapPlaceRecords> {
    const placeId = id?.trim();
    if (!placeId) {
      throw new BadRequestException('Thiếu mã địa điểm cần tải dữ liệu.');
    }

    const result = await this.getPool().query<MapPlaceRecordsRow>(
      `WITH RECURSIVE selected_root AS (
         SELECT e.id, e.ma_thuc_the
         FROM ${this.qualifiedTable('thuc_the_diem_den')} e
         WHERE e.id::text = $1 OR e.ma_thuc_the = $1
         ORDER BY CASE WHEN e.id::text = $1 THEN 0 ELSE 1 END
         LIMIT 1
       ),
       destination_tree AS (
         SELECT id, ma_thuc_the
         FROM selected_root
         UNION
         SELECT child.id, child.ma_thuc_the
         FROM ${this.qualifiedTable('thuc_the_diem_den')} child
         JOIN destination_tree parent
           ON child.ma_cha = parent.ma_thuc_the
       )
       SELECT EXISTS(SELECT 1 FROM selected_root) AS "placeFound",
              COALESCE((
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'code', artifact.ma_hien_vat,
                    'latitude', artifact.vi_do::text,
                    'longitude', artifact.kinh_do::text,
                    'name', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'ten_hien_vat_en', ''),
                                    NULLIF(artifact.ten_tieng_anh, ''),
                                    artifact.ten_hien_vat)
                      WHEN $2::text = 'lo'
                      THEN ${localizedLaoValue('artifact', 'ten_hien_vat', ['ten_hien_vat_lo', 'ten_hien_vat_lao', 'ten_tieng_lao'])}
                      ELSE artifact.ten_hien_vat END,
                    'areaName', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact_area)->>'ten_tieng_viet_en', ''),
                                    NULLIF(artifact_area.ten_tieng_anh, ''),
                                    artifact_area.ten_tieng_viet)
                      WHEN $2::text = 'lo'
                      THEN ${localizedLaoValue('artifact_area', 'ten_tieng_viet', ['ten_tieng_lao', 'ten_tieng_viet_lo', 'ten_tieng_viet_lao'])}
                      ELSE artifact_area.ten_tieng_viet END,
                    'category', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'loai_hien_vat_en', ''),
                                    artifact.loai_hien_vat)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'loai_hien_vat')}
                      ELSE artifact.loai_hien_vat END,
                    'period', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'nien_dai_en', ''),
                                    artifact.nien_dai)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'nien_dai')}
                      ELSE artifact.nien_dai END,
                    'material', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'chat_lieu_en', ''),
                                    artifact.chat_lieu)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'chat_lieu')}
                      ELSE artifact.chat_lieu END,
                    'size', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'kich_thuoc_en', ''),
                                    artifact.kich_thuoc)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'kich_thuoc')}
                      ELSE artifact.kich_thuoc END,
                    'condition', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'tinh_trang_bao_quan_en', ''),
                                    artifact.tinh_trang_bao_quan)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'tinh_trang_bao_quan')}
                      ELSE artifact.tinh_trang_bao_quan END,
                    'location', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'vi_tri_dat_de_en', ''),
                                    artifact.vi_tri_dat_de)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'vi_tri_dat_de')}
                      ELSE artifact.vi_tri_dat_de END,
                    'description', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'noi_dung_thuyet_minh_ai_en', ''),
                                    NULLIF(to_jsonb(artifact)->>'cau_chuyen_lich_su_en', ''),
                                    artifact.noi_dung_thuyet_minh_ai,
                                    artifact.cau_chuyen_lich_su)
                      WHEN $2::text = 'lo'
                      THEN COALESCE(${localizedLaoValue('artifact', 'noi_dung_thuyet_minh_ai')},
                                    ${localizedLaoValue('artifact', 'cau_chuyen_lich_su')})
                      ELSE COALESCE(artifact.noi_dung_thuyet_minh_ai,
                                    artifact.cau_chuyen_lich_su) END,
                    'historicalValue', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'gia_tri_lich_su_en', ''),
                                    artifact.gia_tri_lich_su)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'gia_tri_lich_su')}
                      ELSE artifact.gia_tri_lich_su END,
                    'culturalValue', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'gia_tri_van_hoa_en', ''),
                                    artifact.gia_tri_van_hoa)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'gia_tri_van_hoa')}
                      ELSE artifact.gia_tri_van_hoa END,
                    'artisticValue', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'gia_tri_nghe_thuat_en', ''),
                                    artifact.gia_tri_nghe_thuat)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'gia_tri_nghe_thuat')}
                      ELSE artifact.gia_tri_nghe_thuat END,
                    'relatedFigures', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'nhan_vat_lich_su_lien_quan_en', ''),
                                    artifact.nhan_vat_lich_su_lien_quan)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'nhan_vat_lich_su_lien_quan')}
                      ELSE artifact.nhan_vat_lich_su_lien_quan END,
                    'relatedEvents', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'su_kien_lien_quan_en', ''),
                                    artifact.su_kien_lien_quan)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'su_kien_lien_quan')}
                      ELSE artifact.su_kien_lien_quan END,
                    'conservation', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'can_bao_ve_dac_biet_en', ''),
                                    artifact.can_bao_ve_dac_biet)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'can_bao_ve_dac_biet')}
                      ELSE artifact.can_bao_ve_dac_biet END,
                    'photoPermission', to_jsonb(artifact)->>'cho_phep_chup_anh',
                    'displayPermission', to_jsonb(artifact)->>'cho_phep_so_hien_vat',
                    'dataSource', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'nguon_thong_tin_en', ''),
                                    artifact.nguon_thong_tin)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'nguon_thong_tin')}
                      ELSE artifact.nguon_thong_tin END,
                    'confidence', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact)->>'muc_do_tin_cay_en', ''),
                                    artifact.muc_do_tin_cay)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact', 'muc_do_tin_cay')}
                      ELSE artifact.muc_do_tin_cay END,
                    'imageUrl', COALESCE(NULLIF(artifact.anh, ''),
                                         artifact_media.duong_dan_file),
                    'images', COALESCE(artifact_media.images, '[]'::jsonb),
                    'imageCaption', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact_media)->>'tieu_de_en', ''),
                                    artifact_media.tieu_de)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact_media', 'tieu_de')}
                      ELSE artifact_media.tieu_de END,
                    'imageAttribution', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(artifact_media)->>'mo_ta_en', ''),
                                    artifact_media.mo_ta)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('artifact_media', 'mo_ta')}
                      ELSE artifact_media.mo_ta END
                  ) ORDER BY artifact.ten_hien_vat, artifact.id
                )
                FROM ${this.qualifiedTable('hien_vat')} artifact
                LEFT JOIN ${this.qualifiedTable('thuc_the_diem_den')} artifact_area
                  ON artifact_area.ma_thuc_the = artifact.ma_thuc_the
                LEFT JOIN LATERAL (
                  SELECT m.duong_dan_file, m.tieu_de, m.mo_ta,
                         to_jsonb(m)->>'tieu_de_en' AS tieu_de_en,
                         to_jsonb(m)->>'mo_ta_en' AS mo_ta_en,
                         to_jsonb(m)->>'tieu_de_lo' AS tieu_de_lo,
                         to_jsonb(m)->>'tieu_de_lao' AS tieu_de_lao,
                         to_jsonb(m)->>'tieu_de_tieng_lao' AS tieu_de_tieng_lao,
                         to_jsonb(m)->>'mo_ta_lo' AS mo_ta_lo,
                         to_jsonb(m)->>'mo_ta_lao' AS mo_ta_lao,
                         to_jsonb(m)->>'mo_ta_tieng_lao' AS mo_ta_tieng_lao,
                         COALESCE((
                           SELECT jsonb_agg(
                                    jsonb_build_object(
                                      'url', image.url,
                                      'caption', image.caption,
                                      'attribution', image.attribution
                                    ) ORDER BY image.sort_order NULLS LAST, image.media_id
                                  )
                           FROM (
                             SELECT DISTINCT ON (
                                      COALESCE(NULLIF(mi.thumbnail, ''),
                                               mi.duong_dan_file)
                                    )
                                    COALESCE(NULLIF(mi.thumbnail, ''),
                                             mi.duong_dan_file) AS url,
                                    CASE WHEN $2::text = 'en'
                                      THEN COALESCE(NULLIF(to_jsonb(mi)->>'tieu_de_en', ''),
                                                    mi.tieu_de)
                                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('mi', 'tieu_de')}
                                      ELSE mi.tieu_de END AS caption,
                                    CASE WHEN $2::text = 'en'
                                      THEN COALESCE(NULLIF(to_jsonb(mi)->>'mo_ta_en', ''),
                                                    mi.mo_ta)
                                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('mi', 'mo_ta')}
                                      ELSE mi.mo_ta END AS attribution,
                                    mi.thu_tu_hien_thi AS sort_order,
                                    mi.id AS media_id
                             FROM ${this.qualifiedTable('media')} mi
                             WHERE mi.ma_thuc_the = artifact.id::text
                               AND mi.doi_tuong_loai = 'hien_vat'
                               AND mi.loai_media = 'image'
                               AND COALESCE(mi.trang_thai, TRUE)
                               AND COALESCE(NULLIF(mi.thumbnail, ''),
                                            mi.duong_dan_file) IS NOT NULL
                             ORDER BY COALESCE(NULLIF(mi.thumbnail, ''),
                                               mi.duong_dan_file),
                                      mi.thu_tu_hien_thi NULLS LAST, mi.id
                           ) image
                         ), '[]'::jsonb) AS images
                  FROM ${this.qualifiedTable('media')} m
                  WHERE m.ma_thuc_the = artifact.id::text
                    AND m.doi_tuong_loai = 'hien_vat'
                    AND m.loai_media = 'image'
                    AND COALESCE(m.trang_thai, TRUE)
                  ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  LIMIT 1
                ) artifact_media ON TRUE
                WHERE artifact.ma_thuc_the IN (
                  SELECT ma_thuc_the FROM destination_tree
                )
              ), '[]'::jsonb) AS artifacts,
              COALESCE((
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'code', amenity.ma_tien_ich,
                    'latitude', detail.vi_do::text,
                    'longitude', detail.kinh_do::text,
                    'name', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(amenity.ten_tieng_anh, ''),
                                    NULLIF(to_jsonb(amenity)->>'ten_tien_ich_en', ''),
                                    amenity.ten_tien_ich)
                      WHEN $2::text = 'lo'
                      THEN ${localizedLaoValue('amenity', 'ten_tien_ich', ['ten_tien_ich_lo', 'ten_tien_ich_lao', 'ten_tien_lao'])}
                      ELSE amenity.ten_tien_ich END,
                    'areaName', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity_area)->>'ten_tieng_viet_en', ''),
                                    NULLIF(amenity_area.ten_tieng_anh, ''),
                                    amenity_area.ten_tieng_viet)
                      WHEN $2::text = 'lo'
                      THEN ${localizedLaoValue('amenity_area', 'ten_tieng_viet', ['ten_tieng_lao', 'ten_tieng_viet_lo', 'ten_tieng_viet_lao'])}
                      ELSE amenity_area.ten_tieng_viet END,
                    'category', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity)->>'loai_hinh_tien_ich_en', ''),
                                    amenity.loai_hinh_tien_ich)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity', 'loai_hinh_tien_ich')}
                      ELSE amenity.loai_hinh_tien_ich END,
                    'location', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'vi_tri_cu_the_en', ''),
                                    detail.vi_tri_cu_the)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'vi_tri_cu_the')}
                      ELSE detail.vi_tri_cu_the END,
                    'status', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'tinh_trang_hoat_dong_en', ''),
                                    detail.tinh_trang_hoat_dong)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'tinh_trang_hoat_dong')}
                      ELSE detail.tinh_trang_hoat_dong END,
                    'hours', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'gio_hoat_dong_en', ''),
                                    detail.gio_hoat_dong)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'gio_hoat_dong')}
                      ELSE detail.gio_hoat_dong END,
                    'free', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'mien_phi_en', ''),
                                    detail.mien_phi)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'mien_phi')}
                      ELSE detail.mien_phi END,
                    'price', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'muc_gia_dich_vu_en', ''),
                                    detail.muc_gia_dich_vu)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'muc_gia_dich_vu')}
                      ELSE detail.muc_gia_dich_vu END,
                    'capacity', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'suc_chua_cong_suat_en', ''),
                                    detail.suc_chua_cong_suat)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'suc_chua_cong_suat')}
                      ELSE detail.suc_chua_cong_suat END,
                    'accessibility', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'ho_tro_nguoi_khuyet_tat_en', ''),
                                    detail.ho_tro_nguoi_khuyet_tat)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'ho_tro_nguoi_khuyet_tat')}
                      ELSE detail.ho_tro_nguoi_khuyet_tat END,
                    'operator', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'don_vi_van_hanh_en', ''),
                                    detail.don_vi_van_hanh)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'don_vi_van_hanh')}
                      ELSE detail.don_vi_van_hanh END,
                    'phone', detail.so_dien_thoai_ho_tro,
                    'notes', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'ghi_chu_en', ''),
                                    detail.ghi_chu)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'ghi_chu')}
                      ELSE detail.ghi_chu END,
                    'equipment', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'trang_thiet_bi_en', ''),
                                    detail.trang_thiet_bi)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'trang_thiet_bi')}
                      ELSE detail.trang_thiet_bi END,
                    'qualityStandard', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'tieu_chuan_chat_luong_en', ''),
                                    detail.tieu_chuan_chat_luong)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'tieu_chuan_chat_luong')}
                      ELSE detail.tieu_chuan_chat_luong END,
                    'technicalDetails', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(detail)->>'dac_diem_ky_thuat_dich_vu_en', ''),
                                    detail.dac_diem_ky_thuat_dich_vu)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('detail', 'dac_diem_ky_thuat_dich_vu')}
                      ELSE detail.dac_diem_ky_thuat_dich_vu END,
                    'paymentMethods', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity)->>'phuong_thuc_thanh_toan_en', ''),
                                    amenity.phuong_thuc_thanh_toan)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity', 'phuong_thuc_thanh_toan')}
                      ELSE amenity.phuong_thuc_thanh_toan END,
                    'signage', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity)->>'bien_chi_dan_en', ''),
                                    amenity.bien_chi_dan)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity', 'bien_chi_dan')}
                      ELSE amenity.bien_chi_dan END,
                    'specialNotes', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity)->>'ghi_chu_dac_biet_en', ''),
                                    amenity.ghi_chu_dac_biet)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity', 'ghi_chu_dac_biet')}
                      ELSE amenity.ghi_chu_dac_biet END,
                    'dataSource', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity)->>'don_vi_dieu_tra_en', ''),
                                    amenity.don_vi_dieu_tra)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity', 'don_vi_dieu_tra')}
                      ELSE amenity.don_vi_dieu_tra END,
                    'confidence', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity)->>'muc_do_tin_cay_en', ''),
                                    amenity.muc_do_tin_cay)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity', 'muc_do_tin_cay')}
                      ELSE amenity.muc_do_tin_cay END,
                    'imageUrl', amenity_media.duong_dan_file,
                    'images', COALESCE(amenity_media.images, '[]'::jsonb),
                    'imageCaption', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity_media)->>'tieu_de_en', ''),
                                    amenity_media.tieu_de)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity_media', 'tieu_de')}
                      ELSE amenity_media.tieu_de END,
                    'imageAttribution', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(amenity_media)->>'mo_ta_en', ''),
                                    amenity_media.mo_ta)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('amenity_media', 'mo_ta')}
                      ELSE amenity_media.mo_ta END
                  ) ORDER BY amenity.ten_tien_ich, amenity.ma_tien_ich
                )
                FROM ${this.qualifiedTable('tien_ich')} amenity
                LEFT JOIN ${this.qualifiedTable('thuc_the_diem_den')} amenity_area
                  ON amenity_area.ma_thuc_the = amenity.ma_thuc_the
                LEFT JOIN LATERAL (
                  SELECT d.*
                  FROM ${this.qualifiedTable('chi_tiet_tien_ich')} d
                  WHERE d.ma_tien_ich = amenity.ma_tien_ich
                  ORDER BY d.updated_at DESC NULLS LAST,
                           d.created_at DESC NULLS LAST
                  LIMIT 1
                ) detail ON TRUE
                LEFT JOIN LATERAL (
                  SELECT m.duong_dan_file, m.tieu_de, m.mo_ta,
                         to_jsonb(m)->>'tieu_de_en' AS tieu_de_en,
                         to_jsonb(m)->>'mo_ta_en' AS mo_ta_en,
                         to_jsonb(m)->>'tieu_de_lo' AS tieu_de_lo,
                         to_jsonb(m)->>'tieu_de_lao' AS tieu_de_lao,
                         to_jsonb(m)->>'tieu_de_tieng_lao' AS tieu_de_tieng_lao,
                         to_jsonb(m)->>'mo_ta_lo' AS mo_ta_lo,
                         to_jsonb(m)->>'mo_ta_lao' AS mo_ta_lao,
                         to_jsonb(m)->>'mo_ta_tieng_lao' AS mo_ta_tieng_lao,
                         COALESCE((
                           SELECT jsonb_agg(
                                    jsonb_build_object(
                                      'url', image.url,
                                      'caption', image.caption,
                                      'attribution', image.attribution
                                    ) ORDER BY image.sort_order NULLS LAST, image.media_id
                                  )
                           FROM (
                             SELECT DISTINCT ON (
                                      COALESCE(NULLIF(mi.thumbnail, ''),
                                               mi.duong_dan_file)
                                    )
                                    COALESCE(NULLIF(mi.thumbnail, ''),
                                             mi.duong_dan_file) AS url,
                                    CASE WHEN $2::text = 'en'
                                      THEN COALESCE(NULLIF(to_jsonb(mi)->>'tieu_de_en', ''),
                                                    mi.tieu_de)
                                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('mi', 'tieu_de')}
                                      ELSE mi.tieu_de END AS caption,
                                    CASE WHEN $2::text = 'en'
                                      THEN COALESCE(NULLIF(to_jsonb(mi)->>'mo_ta_en', ''),
                                                    mi.mo_ta)
                                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('mi', 'mo_ta')}
                                      ELSE mi.mo_ta END AS attribution,
                                    mi.thu_tu_hien_thi AS sort_order,
                                    mi.id AS media_id
                             FROM ${this.qualifiedTable('media')} mi
                             WHERE mi.ma_thuc_the = amenity.ma_tien_ich
                               AND mi.doi_tuong_loai = 'tien_ich'
                               AND mi.loai_media = 'image'
                               AND COALESCE(mi.trang_thai, TRUE)
                               AND COALESCE(NULLIF(mi.thumbnail, ''),
                                            mi.duong_dan_file) IS NOT NULL
                             ORDER BY COALESCE(NULLIF(mi.thumbnail, ''),
                                               mi.duong_dan_file),
                                      mi.thu_tu_hien_thi NULLS LAST, mi.id
                           ) image
                         ), '[]'::jsonb) AS images
                  FROM ${this.qualifiedTable('media')} m
                  WHERE m.ma_thuc_the = amenity.ma_tien_ich
                    AND m.doi_tuong_loai = 'tien_ich'
                    AND m.loai_media = 'image'
                    AND COALESCE(m.trang_thai, TRUE)
                  ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  LIMIT 1
                ) amenity_media ON TRUE
                WHERE amenity.ma_thuc_the IN (
                  SELECT ma_thuc_the FROM destination_tree
                )
              ), '[]'::jsonb) AS amenities,
              COALESCE((
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'code', figure.ma_danh_nhan,
                    'canonicalName', figure.ten_chinh_thuc,
                    'canonicalNameEn', COALESCE(
                      NULLIF(to_jsonb(figure)->>'ten_chinh_thuc_en', ''),
                      NULLIF(figure.ten_tieng_anh, '')
                    ),
                    'birthDateIso', to_char(figure.sinh_duong_lich, 'YYYY-MM-DD'),
                    'deathDateIso', to_char(figure.mat_duong_lich, 'YYYY-MM-DD'),
                    'name', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'ten_chinh_thuc_en', ''),
                                    NULLIF(figure.ten_tieng_anh, ''),
                                    figure.ten_chinh_thuc)
                      WHEN $2::text = 'lo'
                      THEN ${localizedLaoValue('figure', 'ten_chinh_thuc', ['ten_chinh_thuc_lo', 'ten_chinh_thuc_lao', 'ten_tieng_lao'])}
                      ELSE figure.ten_chinh_thuc END,
                    'nameEn', COALESCE(
                      NULLIF(to_jsonb(figure)->>'ten_chinh_thuc_en', ''),
                      NULLIF(figure.ten_tieng_anh, '')
                    ),
                    'areaName', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_area)->>'ten_tieng_viet_en', ''),
                                    figure_area.ten_tieng_anh,
                                    figure_area.ten_tieng_viet)
                      WHEN $2::text = 'lo'
                      THEN ${localizedLaoValue('figure_area', 'ten_tieng_viet', ['ten_tieng_lao', 'ten_tieng_viet_lo', 'ten_tieng_viet_lao'])}
                      ELSE figure_area.ten_tieng_viet END,
                    'birthName', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'ten_khai_sinh_en', ''),
                                    figure.ten_khai_sinh)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'ten_khai_sinh')}
                      ELSE figure.ten_khai_sinh END,
                    'alternateNames', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'ten_tu_hieu_en', ''),
                                    figure.ten_tu_hieu)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'ten_tu_hieu')}
                      ELSE figure.ten_tu_hieu END,
                    'role', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'loai_nhan_vat_en', ''),
                                    figure.loai_nhan_vat)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'loai_nhan_vat')}
                      ELSE figure.loai_nhan_vat END,
                    'title', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'danh_hieu_en', ''),
                                    figure.danh_hieu)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'danh_hieu')}
                      ELSE figure.danh_hieu END,
                    'period', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'thoi_ky_lich_su_en', ''),
                                    figure.thoi_ky_lich_su)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'thoi_ky_lich_su')}
                      ELSE figure.thoi_ky_lich_su END,
                    'birthDate', to_char(figure.sinh_duong_lich, 'DD/MM/YYYY'),
                    'deathDate', to_char(figure.mat_duong_lich, 'DD/MM/YYYY'),
                    'hometown', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'que_quan_goc_en', ''),
                                    figure.que_quan_goc)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'que_quan_goc')}
                      ELSE figure.que_quan_goc END,
                    'birthplace', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'noi_sinh_en', ''),
                                    figure.noi_sinh)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'noi_sinh')}
                      ELSE figure.noi_sinh END,
                    'burialPlace', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'noi_an_tang_en', ''),
                                    figure.noi_an_tang)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'noi_an_tang')}
                      ELSE figure.noi_an_tang END,
                    'biography', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'tom_tat_tieu_su_en', ''),
                                    figure_detail.tom_tat_tieu_su)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'tom_tat_tieu_su')}
                      ELSE figure_detail.tom_tat_tieu_su END,
                    'achievements', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'cong_trang_noi_bat_en', ''),
                                    figure_detail.cong_trang_noi_bat)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'cong_trang_noi_bat')}
                      ELSE figure_detail.cong_trang_noi_bat END,
                    'regionalContribution', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'dong_gop_xu_nghe_en', ''),
                                    figure_detail.dong_gop_xu_nghe)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'dong_gop_xu_nghe')}
                      ELSE figure_detail.dong_gop_xu_nghe END,
                    'thought', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'tu_tuong_triet_ly_en', ''),
                                    figure_detail.tu_tuong_triet_ly)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'tu_tuong_triet_ly')}
                      ELSE figure_detail.tu_tuong_triet_ly END,
                    'works', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'tac_pham_truoc_tac_en', ''),
                                    figure_detail.tac_pham_truoc_tac)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'tac_pham_truoc_tac')}
                      ELSE figure_detail.tac_pham_truoc_tac END,
                    'family', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'than_phu_than_mau_dong_ho_en', ''),
                                    figure_detail.than_phu_than_mau_dong_ho)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'than_phu_than_mau_dong_ho')}
                      ELSE figure_detail.than_phu_than_mau_dong_ho END,
                    'memorialSites', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_detail)->>'di_tich_tho_tuong_en', ''),
                                    figure_detail.di_tich_tho_tuong)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_detail', 'di_tich_tho_tuong')}
                      ELSE figure_detail.di_tich_tho_tuong END,
                    'dataSource', COALESCE(figure_detail.nguon_tham_chieu,
                                           figure_detail.dc_source),
                    'confidence', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure)->>'muc_do_tin_cay_en', ''),
                                    figure.muc_do_tin_cay)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure', 'muc_do_tin_cay')}
                      ELSE figure.muc_do_tin_cay END,
                    'imageUrl', COALESCE(figure_detail.logo,
                                         figure_media.duong_dan_file),
                    'images', COALESCE(figure_media.images, '[]'::jsonb),
                    'imageCaption', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_media)->>'tieu_de_en', ''),
                                    figure_media.tieu_de)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_media', 'tieu_de')}
                      ELSE figure_media.tieu_de END,
                    'imageAttribution', CASE WHEN $2::text = 'en'
                      THEN COALESCE(NULLIF(to_jsonb(figure_media)->>'mo_ta_en', ''),
                                    figure_media.mo_ta)
                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('figure_media', 'mo_ta')}
                      ELSE figure_media.mo_ta END
                  ) ORDER BY figure.ten_chinh_thuc, figure.ma_danh_nhan
                )
                FROM ${this.qualifiedTable('danh_nhan')} figure
                LEFT JOIN ${this.qualifiedTable('chi_tiet_danh_nhan')} figure_detail
                  ON figure_detail.ma_danh_nhan = figure.ma_danh_nhan
                LEFT JOIN ${this.qualifiedTable('thuc_the_diem_den')} figure_area
                  ON figure_area.ma_thuc_the = figure.ma_thuc_the
                LEFT JOIN LATERAL (
                  SELECT m.duong_dan_file, m.tieu_de, m.mo_ta,
                         to_jsonb(m)->>'tieu_de_en' AS tieu_de_en,
                         to_jsonb(m)->>'mo_ta_en' AS mo_ta_en,
                         to_jsonb(m)->>'tieu_de_lo' AS tieu_de_lo,
                         to_jsonb(m)->>'tieu_de_lao' AS tieu_de_lao,
                         to_jsonb(m)->>'tieu_de_tieng_lao' AS tieu_de_tieng_lao,
                         to_jsonb(m)->>'mo_ta_lo' AS mo_ta_lo,
                         to_jsonb(m)->>'mo_ta_lao' AS mo_ta_lao,
                         to_jsonb(m)->>'mo_ta_tieng_lao' AS mo_ta_tieng_lao,
                         COALESCE((
                           SELECT jsonb_agg(
                                    jsonb_build_object(
                                      'url', image.url,
                                      'caption', image.caption,
                                      'attribution', image.attribution
                                    ) ORDER BY image.sort_order NULLS LAST, image.media_id
                                  )
                           FROM (
                             SELECT DISTINCT ON (
                                      COALESCE(NULLIF(mi.thumbnail, ''),
                                               mi.duong_dan_file)
                                    )
                                    COALESCE(NULLIF(mi.thumbnail, ''),
                                             mi.duong_dan_file) AS url,
                                    CASE WHEN $2::text = 'en'
                                      THEN COALESCE(NULLIF(to_jsonb(mi)->>'tieu_de_en', ''),
                                                    mi.tieu_de)
                                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('mi', 'tieu_de')}
                                      ELSE mi.tieu_de END AS caption,
                                    CASE WHEN $2::text = 'en'
                                      THEN COALESCE(NULLIF(to_jsonb(mi)->>'mo_ta_en', ''),
                                                    mi.mo_ta)
                                      WHEN $2::text = 'lo' THEN ${localizedLaoValue('mi', 'mo_ta')}
                                      ELSE mi.mo_ta END AS attribution,
                                    mi.thu_tu_hien_thi AS sort_order,
                                    mi.id AS media_id
                             FROM ${this.qualifiedTable('media')} mi
                             WHERE mi.ma_thuc_the = figure.ma_danh_nhan
                               AND mi.doi_tuong_loai = 'danh_nhan'
                               AND mi.loai_media = 'image'
                               AND COALESCE(mi.trang_thai, TRUE)
                               AND COALESCE(NULLIF(mi.thumbnail, ''),
                                            mi.duong_dan_file) IS NOT NULL
                             ORDER BY COALESCE(NULLIF(mi.thumbnail, ''),
                                               mi.duong_dan_file),
                                      mi.thu_tu_hien_thi NULLS LAST, mi.id
                           ) image
                         ), '[]'::jsonb) AS images
                  FROM ${this.qualifiedTable('media')} m
                  WHERE m.ma_thuc_the = figure.ma_danh_nhan
                    AND m.doi_tuong_loai = 'danh_nhan'
                    AND m.loai_media = 'image'
                    AND COALESCE(m.trang_thai, TRUE)
                  ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
                  LIMIT 1
                ) figure_media ON TRUE
                WHERE figure.ma_thuc_the IN (
                  SELECT ma_thuc_the FROM destination_tree
                )
              ), '[]'::jsonb) AS figures`,
      [placeId, language],
    );

    const records = result.rows[0];
    if (!records?.placeFound) {
      throw new NotFoundException(
        'Địa điểm không có trong danh mục dữ liệu dự án.',
      );
    }

    return {
      artifacts: records.artifacts ?? [],
      amenities: records.amenities ?? [],
      figures: records.figures ?? [],
    };
  }

  locatePlace(id: string | undefined): Promise<MapCoordinates> {
    if (!id?.trim()) {
      throw new BadRequestException('Thiếu mã địa điểm cần định vị.');
    }
    const place = this.knownPlaces.get(id);
    if (!place) {
      throw new NotFoundException(
        'Địa điểm không có trong danh mục bản đồ hiện tại.',
      );
    }
    if (place.lat !== null && place.lng !== null) {
      return Promise.resolve({
        lat: place.lat,
        lng: place.lng,
        displayName: place.address ?? place.name,
      });
    }
    if (!place.address?.trim()) {
      throw new BadRequestException(
        'CSDL của dự án chưa có tọa độ hoặc địa chỉ để tra cứu.',
      );
    }

    const query = `${place.address}, Nghệ An, Việt Nam`;
    const cacheKey = query
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('vi')
      .replace(/\s+/g, ' ')
      .trim();
    const cached = this.geocodeCache.get(cacheKey);
    if (cached) return cached;

    const request = this.geocodeQueue.then(async () => {
      const delay = Math.max(0, 1000 - (Date.now() - this.lastGeocodeAt));
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      this.lastGeocodeAt = Date.now();
      return this.fetchCoordinates(query);
    });
    this.geocodeCache.set(cacheKey, request);
    this.geocodeQueue = request.then(
      () => undefined,
      () => {
        this.geocodeCache.delete(cacheKey);
      },
    );
    return request;
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  private mapCatalogRow(row: MapCatalogRow, language: SiteLanguage): MapPlace {
    const lat = this.readCoordinate(row.latitude, -90, 90);
    const lng = this.readCoordinate(row.longitude, -180, 180);
    const imageUrl = this.safeImageUrl(row.imageUrl);
    let publicImageUrl = imageUrl;
    if (imageUrl?.startsWith('/api/public/media/drive/')) {
      if (
        row.source === 'database' &&
        row.group === 'destinations' &&
        /^\d+$/u.test(row.id)
      ) {
        publicImageUrl = `/api/public/destinations/${encodeURIComponent(row.id)}/image`;
      } else if (row.group === 'events') {
        publicImageUrl = this.publicEventImageUrl(row, imageUrl);
      }
    }
    const details = [
      { label: 'Mã hồ sơ', value: row.code },
      { label: 'Địa điểm cha', value: row.parentName },
      { label: 'Cấp độ', value: row.level },
      { label: 'Lịch sử', value: row.history },
      { label: 'Giá trị nổi bật', value: row.highlight },
      { label: 'Thời điểm tham quan đẹp nhất', value: row.bestTime },
    ].flatMap(({ label, value }) =>
      value
        ? [
            {
              label: language === 'en' ? this.detailLabelEnglish(label) : label,
              value,
            },
          ]
        : [],
    );
    const sectionMedia = this.readSectionMedia(
      row.sectionMedia ?? row.sectionImages,
    );
    const coverImages = this.readImageUrls(row.coverImages, null);

    return {
      id: String(row.id),
      source: row.source,
      group: row.group,
      sourceLabel: row.sourceLabel ?? '',
      name: row.name ?? '',
      description: row.summary,
      address: row.address,
      lat: lat === null || lng === null ? null : lat,
      lng: lat === null || lng === null ? null : lng,
      imageUrl: coverImages[0] ?? publicImageUrl,
      bestTime: row.bestTime,
      seasonDescription: row.seasonDescription,
      photoSpots: row.photoSpots,
      seasonalActivities: row.seasonalActivities,
      weatherNotes: row.weatherNotes,
      images: this.readImageUrls(row.images, publicImageUrl),
      coverImages,
      media: this.readMedia(row.media),
      sectionImages: sectionMedia
        .filter((item) => item.type === 'image')
        .map(({ id, sectionKey, paragraphIndex, url }) => ({
          id,
          sectionKey,
          paragraphIndex,
          url,
        })),
      sectionMedia,
      type: row.category,
      status:
        language === 'en'
          ? row.active === false
            ? 'Hidden'
            : 'Visible'
          : row.active === false
            ? 'Đang ẩn'
            : 'Đang hiển thị',
      details,
      linkUrl: null,
      contentSections: this.readEntityContent(row.entityContent, language),
    };
  }

  private publicEventImageUrl(row: MapCatalogRow, imageUrl: string): string {
    const source =
      row.source === 'festivals' || row.source === 'cultural-events'
        ? row.source
        : null;
    const eventId = /:(\d+)$/u.exec(row.id)?.[1];
    return source && eventId
      ? `/api/public/events/image?source=${source}&id=${eventId}`
      : imageUrl;
  }

  private detailLabelEnglish(label: string): string {
    const labels: Record<string, string> = {
      'Mã hồ sơ': 'Record code',
      'Địa điểm cha': 'Parent location',
      'Cấp độ': 'Level',
      'Lịch sử': 'History',
      'Giá trị nổi bật': 'Highlights',
      'Thời điểm tham quan đẹp nhất': 'Best time to visit',
    };
    return labels[label] ?? label;
  }

  private readEntityContent(
    value: unknown,
    language: SiteLanguage,
  ): { key: string; title: string; value: string }[] {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
    const content = value as Record<string, unknown>;
    const definitions: [string, string, string][] = [
      ['mo_ta_chung', 'Giới thiệu', 'Introduction'],
      ['noi_dung_tong_hop', 'Nội dung tổng hợp', 'Overview'],
      ['lich_su_hinh_thanh', 'Lịch sử hình thành', 'History'],
      ['lich_su', 'Lịch sử hình thành', 'History'],
      ['y_nghia_lich_su', 'Ý nghĩa lịch sử', 'Historical significance'],
      ['gia_tri_noi_bat', 'Giá trị nổi bật', 'Highlights'],
      ['gia_tri_du_lich', 'Giá trị du lịch', 'Tourism value'],
      ['cau_chuyen_tom_tat', 'Câu chuyện tóm tắt', 'Story'],
      ['truyen_thuyet', 'Câu chuyện', 'Legend'],
      ['dac_diem_kien_truc', 'Đặc điểm kiến trúc', 'Architecture'],
      ['gia_tri_kien_truc', 'Đặc điểm kiến trúc', 'Architecture'],
      ['gia_tri_tam_linh', 'Giá trị tâm linh', 'Spiritual significance'],
      ['dac_diem_canh_quan', 'Đặc điểm cảnh quan', 'Landscape'],
      ['gia_tri_canh_quan', 'Đặc điểm cảnh quan', 'Landscape'],
      ['dac_diem_sinh_thai', 'Đặc điểm sinh thái', 'Ecology'],
      ['gia_tri_giao_duc', 'Giá trị giáo dục', 'Educational value'],
      ['mo_ta_chi_tiet', 'Mô tả chi tiết', 'Details'],
      ['noi_dung_thuyet_minh', 'Nội dung thuyết minh', 'Audio guide'],
      ['cau_chuyen_ke', 'Câu chuyện kể', 'Story'],
      ['noi_dung_chinh', 'Nội dung chính', 'Main content'],
      ['danh_sach_faq', 'Câu hỏi thường gặp', 'Frequently asked questions'],
      ['gio_hoat_dong', 'Giờ hoạt động', 'Opening hours'],
      ['thoi_gian_mo_cua', 'Giờ hoạt động', 'Opening hours'],
      ['gia_ve', 'Giá vé', 'Admission'],
      ['gia_ve_rieng', 'Giá vé', 'Admission'],
      [
        'thoi_luong_tham_quan_trung_binh',
        'Thời gian tham quan',
        'Visit duration',
      ],
      ['thoi_gian_tham_quan_tb', 'Thời gian tham quan', 'Visit duration'],
      ['suc_chua_cong_suat', 'Sức chứa', 'Capacity'],
      ['doi_tuong_khach_phu_hop', 'Đối tượng phù hợp', 'Suitable for'],
      ['tiep_can_khuyet_tat', 'Tiếp cận người khuyết tật', 'Accessibility'],
      ['luu_y_an_toan', 'Lưu ý an toàn', 'Safety information'],
      ['khuyen_cao', 'Khuyến cáo', 'Recommendations'],
      ['diem_check_in', 'Điểm check-in', 'Photo spots'],
      [
        'thoi_diem_tham_quan_dep_nhat',
        'Thời điểm tham quan đẹp',
        'Best time to visit',
      ],
      ['dia_diem', 'Địa điểm', 'Location'],
      ['ten_xa_phuong', 'Địa phương', 'Locality'],
      ['tu_ngay', 'Từ ngày', 'From'],
      ['den_ngay', 'Đến ngày', 'To'],
      ['quy_mo', 'Quy mô', 'Scale'],
    ];
    return definitions.flatMap(([key, title, titleEnglish]) => {
      const valueText =
        typeof content[key] === 'number'
          ? String(content[key])
          : typeof content[key] === 'string'
            ? content[key].trim()
            : '';
      return valueText
        ? [
            {
              key,
              title: language === 'en' ? titleEnglish : title,
              value: valueText,
            },
          ]
        : [];
    });
  }

  private async fetchCoordinates(query: string): Promise<MapCoordinates> {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.search = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      limit: '1',
      'accept-language': 'vi',
      countrycodes: 'vn',
      addressdetails: '1',
    }).toString();

    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Atlas-NgheAn-Map/1.0',
        },
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : 'Lỗi không xác định';
      throw new ServiceUnavailableException(
        `Không thể tra cứu địa chỉ qua OpenStreetMap: ${reason}`,
      );
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `OpenStreetMap trả về HTTP ${response.status} khi tra cứu địa chỉ.`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new BadGatewayException(
        'OpenStreetMap trả về kết quả địa chỉ không hợp lệ.',
      );
    }

    if (!Array.isArray(payload) || !this.isRecord(payload[0])) {
      throw new NotFoundException(
        'Không tìm thấy tọa độ phù hợp cho địa chỉ này.',
      );
    }
    const result = payload[0];
    const addressType = this.readText(result, ['addresstype', 'type']);
    if (
      ['country', 'state', 'province', 'county'].includes(addressType ?? '')
    ) {
      throw new NotFoundException(
        'Địa chỉ quá rộng để đặt marker chính xác trên bản đồ.',
      );
    }

    const lat = this.readCoordinate(result.lat, -90, 90);
    const lng = this.readCoordinate(result.lon, -180, 180);
    if (
      lat === null ||
      lng === null ||
      lat < 17.5 ||
      lat > 21 ||
      lng < 102 ||
      lng > 106.5
    ) {
      throw new NotFoundException(
        'Không tìm thấy địa chỉ phù hợp trong phạm vi Nghệ An.',
      );
    }

    return {
      lat,
      lng,
      displayName: this.readText(result, ['display_name']) ?? query,
    };
  }

  private readCoordinate(
    value: unknown,
    min: number,
    max: number,
  ): number | null {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    const coordinate = Number(value);
    return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max
      ? coordinate
      : null;
  }

  private readText(
    record: Record<string, unknown>,
    fields: string[],
  ): string | null {
    for (const field of fields) {
      const value = record[field];
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
    }
    return null;
  }

  private safeImageUrl(value: string | null): string | null {
    if (!value?.trim()) return null;
    const driveProxyMatch =
      /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u.exec(value);
    if (driveProxyMatch) {
      return `/api/public/media/drive/${encodeURIComponent(driveProxyMatch[1]!)}`;
    }
    if (/^https:\/\/drive\.google\.com\//iu.test(value)) {
      const fileId =
        value.match(
          /(?:^|\/)file\/d\/([A-Za-z0-9_-]{10,200})(?:\/|[?#]|$)/u,
        )?.[1] ?? value.match(/[?&]id=([A-Za-z0-9_-]{10,200})(?:&|$)/u)?.[1];
      if (fileId) {
        return `/api/public/media/drive/${encodeURIComponent(fileId)}`;
      }
    }
    if (
      value.startsWith('/media-files/') ||
      value.startsWith('/uploads/') ||
      /^\/api\/public\/panoramas\/360\/\d+\/image$/u.test(value) ||
      /^\/api\/public\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(value)
    ) {
      return value;
    }
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:'
        ? url.toString()
        : null;
    } catch {
      return null;
    }
  }

  private readImageUrls(value: unknown, fallback: string | null): string[] {
    const candidates = Array.isArray(value) ? value : [];
    const urls = [fallback, ...candidates].flatMap((candidate) => {
      if (typeof candidate !== 'string') return [];
      const url = this.safeImageUrl(candidate);
      return url ? [url] : [];
    });
    return [...new Set(urls)];
  }

  private readSectionMedia(value: unknown): MapPlaceSectionMedia[] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      const type = this.isRecord(item) ? (item.type ?? 'image') : null;
      if (
        !this.isRecord(item) ||
        (typeof item.id !== 'string' && typeof item.id !== 'number') ||
        (type !== 'image' && type !== 'video') ||
        typeof item.sectionKey !== 'string' ||
        !/^[a-z0-9_-]+$/u.test(item.sectionKey) ||
        (item.paragraphIndex !== undefined &&
          (typeof item.paragraphIndex !== 'number' ||
            !Number.isInteger(item.paragraphIndex) ||
            item.paragraphIndex < 0)) ||
        typeof item.url !== 'string'
      ) {
        return [];
      }
      const url = this.safeImageUrl(item.url);
      if (!url) return [];
      const paragraphIndex =
        typeof item.paragraphIndex === 'number' ? item.paragraphIndex : 0;
      return [
        {
          id: String(item.id),
          type,
          sectionKey: item.sectionKey,
          paragraphIndex,
          url,
          thumbnail:
            typeof item.thumbnail === 'string'
              ? this.safeImageUrl(item.thumbnail)
              : null,
        },
      ];
    });
  }

  private readMedia(value: unknown): MapPlaceMedia[] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      if (
        !this.isRecord(item) ||
        (item.type !== 'audio' && item.type !== 'video') ||
        typeof item.url !== 'string'
      ) {
        return [];
      }
      const url = this.safeImageUrl(item.url);
      if (!url) return [];
      return [
        {
          ...(typeof item.id === 'string' && /^[1-9]\d*$/u.test(item.id)
            ? { id: item.id }
            : {}),
          type: item.type,
          title: this.readText(item, ['title']),
          url,
          thumbnail:
            typeof item.thumbnail === 'string'
              ? this.safeImageUrl(item.thumbnail)
              : null,
        },
      ];
    });
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private qualifiedTable(tableName: string): string {
    return `${this.quoteIdentifier(this.schemaName)}.${this.quoteIdentifier(tableName)}`;
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }

  private get schemaName(): string {
    return this.configService.get<string>('TEST_DB_SCHEMA') || 'public';
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD để tải dữ liệu bản đồ từ CSDL dự án.',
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
}
