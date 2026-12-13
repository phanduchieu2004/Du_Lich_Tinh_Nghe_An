import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { ApiRecord } from './response-validation.js';

@Injectable()
export class CsdlVhttdlService {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

  async getTourismPlaces(): Promise<ApiRecord[]> {
    const schema = this.quoteIdentifier(
      this.configService.get<string>('TEST_DB_SCHEMA') || 'public',
    );
    try {
      const result = await this.getPool().query(
        `SELECT d.*,
                COALESCE(cover.duong_dan_file, d.logo) AS image_url
         FROM ${schema}.${this.quoteIdentifier('vhttdl_diem_du_lich')} d
         LEFT JOIN LATERAL (
           SELECT CASE WHEN m.anh_360 IS TRUE
                     THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                     ELSE COALESCE(m.thumbnail, m.duong_dan_file)
                   END AS duong_dan_file
           FROM ${schema}.${this.quoteIdentifier('media')} m
           WHERE m.ma_thuc_the = d.id::text
             AND m.doi_tuong_loai = 'thuc_the_diem_den'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
           ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
           LIMIT 1
         ) cover ON TRUE
         ORDER BY d.ten_diem`,
      );
      return result.rows.map((row) =>
        this.withLocalizedFields(
          {
            id: row.id,
            tenDiem: row.ten_diem,
            tenXaPhuong: row.ten_xa_phuong,
            moTa: row.mo_ta,
            lat: row.lat,
            longitude: row.longitude,
            long: row.longitude,
            files: row.files,
            ...(row.image_url ? { imageUrl: row.image_url } : {}),
            ...this.readRaw(
              row.raw_data,
              row.raw_data_en,
              row.raw_data_lo,
              row.raw_data_lao,
            ),
          },
          row,
          {
            tenDiem: 'ten_diem',
            tenXaPhuong: 'ten_xa_phuong',
            moTa: 'mo_ta',
          },
        ),
      );
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '42P01'
      ) {
        return [];
      }
      throw error;
    }
  }

  async getTraditionalFestivals(): Promise<ApiRecord[]> {
    const schema = this.quoteIdentifier(
      this.configService.get<string>('TEST_DB_SCHEMA') || 'public',
    );
    try {
      const result = await this.getPool().query(
        `SELECT h.*,
                COALESCE(cover.duong_dan_file, h.logo) AS image_url
         FROM ${schema}.${this.quoteIdentifier('vhttdl_le_hoi')} h
         LEFT JOIN LATERAL (
           SELECT CASE WHEN m.anh_360 IS TRUE
                     THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                     ELSE COALESCE(m.thumbnail, m.duong_dan_file)
                   END AS duong_dan_file
           FROM ${schema}.${this.quoteIdentifier('media')} m
           WHERE m.ma_thuc_the = h.id::text
             AND m.doi_tuong_loai = 'vhttdl_le_hoi'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
           ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
           LIMIT 1
         ) cover ON TRUE
         ORDER BY h.tu_ngay DESC NULLS LAST, h.ten_le_hoi`,
      );
      return result.rows.map((row) =>
        this.withLocalizedFields(
          {
            id: row.id,
            tenLeHoi: row.ten_le_hoi,
            tuNgay: row.tu_ngay,
            denNgay: row.den_ngay,
            tenXaPhuong: row.ten_xa_phuong,
            diaDiem: row.dia_diem,
            quyMo: row.quy_mo,
            noiDungChinh: row.noi_dung_chinh,
            files: row.files,
            ...(row.image_url ? { imageUrl: row.image_url } : {}),
            ...this.readRaw(
              row.raw_data,
              row.raw_data_en,
              row.raw_data_lo,
              row.raw_data_lao,
            ),
          },
          row,
          {
            tenLeHoi: 'ten_le_hoi',
            tenXaPhuong: 'ten_xa_phuong',
            diaDiem: 'dia_diem',
            quyMo: 'quy_mo',
            noiDungChinh: 'noi_dung_chinh',
          },
        ),
      );
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '42P01'
      ) {
        return [];
      }
      throw error;
    }
  }

  async getCulturalEvents(): Promise<ApiRecord[]> {
    const schema = this.quoteIdentifier(
      this.configService.get<string>('TEST_DB_SCHEMA') || 'public',
    );
    try {
      const result = await this.getPool().query(
        `SELECT e.*,
                COALESCE(cover.duong_dan_file, e.logo) AS image_url
         FROM ${schema}.${this.quoteIdentifier('vhttdl_su_kien_van_hoa')} e
         LEFT JOIN LATERAL (
           SELECT CASE WHEN m.anh_360 IS TRUE
                     THEN '/api/public/panoramas/360/' || m.id::text || '/image'
                     ELSE COALESCE(m.thumbnail, m.duong_dan_file)
                   END AS duong_dan_file
           FROM ${schema}.${this.quoteIdentifier('media')} m
           WHERE m.ma_thuc_the = e.id::text
             AND m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'
             AND m.loai_media = 'image'
             AND COALESCE(m.trang_thai, TRUE)
           ORDER BY m.thu_tu_hien_thi NULLS LAST, m.id
           LIMIT 1
         ) cover ON TRUE
         ORDER BY e.tu_ngay DESC NULLS LAST, e.ten_su_kien`,
      );
      return result.rows.map((row) =>
        this.withLocalizedFields(
          {
            id: row.id,
            tenSuKien: row.ten_su_kien,
            tuNgay: row.tu_ngay,
            denNgay: row.den_ngay,
            tenXaPhuong: row.ten_xa_phuong,
            diaDiem: row.dia_diem,
            noiDung: row.noi_dung,
            files: row.files,
            donViQuanLy: row.don_vi_quan_ly,
            ...(row.image_url ? { imageUrl: row.image_url } : {}),
            ...this.readRaw(
              row.raw_data,
              row.raw_data_en,
              row.raw_data_lo,
              row.raw_data_lao,
            ),
          },
          row,
          {
            tenSuKien: 'ten_su_kien',
            tenXaPhuong: 'ten_xa_phuong',
            diaDiem: 'dia_diem',
            noiDung: 'noi_dung',
            donViQuanLy: 'don_vi_quan_ly',
          },
        ),
      );
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '42P01'
      ) {
        return [];
      }
      throw error;
    }
  }

  async getFamilyCultureReport(): Promise<ApiRecord> {
    const rows = await this.getRows(
      'vhttdl_cong_tac_gia_dinh',
      (row) => ({
        id: row.id,
        namBaoCao: row.nam_bao_cao,
        tyLeGiaDinhVanHoa: row.ty_le_gia_dinh_van_hoa,
        soHoGiaDinhChaMeSongVoiCon: row.so_ho_gia_dinh_cha_me_song_voi_con,
        soHoGiaDinh1TheHe: row.so_ho_gia_dinh_1_the_he,
        soHoGiaDinh2TheHe: row.so_ho_gia_dinh_2_the_he,
        soHoGiaDinh3TheHeTroLen: row.so_ho_gia_dinh_3_the_he_tro_len,
        soHoGiaDinhKhac: row.so_ho_gia_dinh_khac,
        ...this.readRaw(
          row.raw_data,
          row.raw_data_en,
          row.raw_data_lo,
          row.raw_data_lao,
        ),
      }),
      {
        namBaoCao: 'nam_bao_cao',
      },
    );
    return rows[0] ?? {};
  }

  async getTraditionalSports(): Promise<ApiRecord[]> {
    return this.getRows(
      'vhttdl_the_thao_dan_toc',
      (row) => ({
        id: row.id,
        tenMonTheThao: row.ten_mon_the_thao,
        tenXaPhuong: row.ten_xa_phuong,
        tenHinhThuc: row.ten_hinh_thuc,
        nguonGoc: row.nguon_goc,
        soNguoi: row.so_nguoi,
        giaiTruyenThong: row.giai_truyen_thong,
        ...this.readRaw(
          row.raw_data,
          row.raw_data_en,
          row.raw_data_lo,
          row.raw_data_lao,
        ),
      }),
      {
        tenMonTheThao: 'ten_mon_the_thao',
        tenXaPhuong: 'ten_xa_phuong',
        tenHinhThuc: 'ten_hinh_thuc',
        nguonGoc: 'nguon_goc',
        giaiTruyenThong: 'giai_truyen_thong',
      },
    );
  }

  async getPublicSportsCompetitions(): Promise<ApiRecord[]> {
    return this.getRows(
      'vhttdl_giai_the_thao_quan_chung',
      (row) => ({
        id: row.id,
        tenGiai: row.ten_giai,
        tenXaPhuong: row.ten_xa_phuong,
        tenMonTheThao: row.ten_mon_the_thao,
        diaDiem: row.dia_diem,
        soVdv: row.so_vdv,
        soNguoiThamGia: row.so_nguoi_tham_gia,
        nganSach: row.ngan_sach,
        xaHoiHoa: row.xa_hoi_hoa,
        ...this.readRaw(
          row.raw_data,
          row.raw_data_en,
          row.raw_data_lo,
          row.raw_data_lao,
        ),
      }),
      {
        tenGiai: 'ten_giai',
        tenXaPhuong: 'ten_xa_phuong',
        tenMonTheThao: 'ten_mon_the_thao',
        diaDiem: 'dia_diem',
      },
    );
  }

  async getEliteSportsReport(): Promise<ApiRecord> {
    const rows = await this.getRows(
      'vhttdl_the_thao_thanh_tich_cao',
      (row) => ({
        id: row.id,
        namBaoCao: row.nam_bao_cao,
        soVanDongVien: row.so_van_dong_vien,
        soHuyChuongToanQuoc: row.so_huy_chuong_toan_quoc,
        soGiaiTheThaoQuanChung: row.so_giai_the_thao_quan_chung,
        ...this.readRaw(
          row.raw_data,
          row.raw_data_en,
          row.raw_data_lo,
          row.raw_data_lao,
        ),
      }),
      {
        namBaoCao: 'nam_bao_cao',
      },
    );
    return rows[0] ?? {};
  }

  async getIndustrySummary(): Promise<ApiRecord[]> {
    return this.getRows(
      'vhttdl_tong_hop',
      (row) => ({
        id: row.id,
        phanLoai: row.phan_loai,
        tenDiem: row.ten_diem,
        diaChi: row.dia_chi,
        moTa: row.mo_ta,
        lat: row.lat,
        longitude: row.longitude,
        tuNgay: row.tu_ngay,
        denNgay: row.den_ngay,
        files: row.files,
        ...this.readRaw(
          row.raw_data,
          row.raw_data_en,
          row.raw_data_lo,
          row.raw_data_lao,
        ),
      }),
      {
        phanLoai: 'phan_loai',
        tenDiem: 'ten_diem',
        diaChi: 'dia_chi',
        moTa: 'mo_ta',
      },
    );
  }

  private async getRows(
    table: string,
    mapRow: (row: Record<string, unknown>) => ApiRecord,
    englishFields: Record<string, string> = {},
  ): Promise<ApiRecord[]> {
    const schema = this.quoteIdentifier(
      this.configService.get<string>('TEST_DB_SCHEMA') || 'public',
    );
    try {
      const result = await this.getPool().query(
        `SELECT * FROM ${schema}.${this.quoteIdentifier(table)} LIMIT 1000`,
      );
      return result.rows.map((row) =>
        this.withLocalizedFields(mapRow(row), row, englishFields),
      );
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === '42P01'
      ) {
        return [];
      }
      throw error;
    }
  }

  private readRaw(
    value: unknown,
    englishValue: unknown,
    laoValue: unknown,
    alternateLaoValue: unknown,
  ): Record<string, unknown> {
    const raw = this.asRecord(value);
    const english = this.asRecord(englishValue);
    const lao = this.asRecord(laoValue);
    const alternateLao = this.asRecord(alternateLaoValue);
    return {
      ...raw,
      ...Object.fromEntries(
        Object.keys(raw).map((key) => [`${key}_en`, english[key]]),
      ),
      ...Object.fromEntries(
        Object.keys(raw).flatMap((key) => [
          [`${key}_lo`, lao[key] ?? alternateLao[key]],
          [`${key}_lao`, alternateLao[key] ?? lao[key]],
        ]),
      ),
    };
  }

  private withLocalizedFields(
    record: ApiRecord,
    row: Record<string, unknown>,
    fields: Record<string, string>,
  ): ApiRecord {
    return {
      ...record,
      ...Object.fromEntries(
        Object.entries(fields).flatMap(([field, column]) => {
          const laoColumns =
            column === 'ten_tieng_viet'
              ? [
                  'ten_tieng_lao',
                  'ten_tieng_viet_lo',
                  'ten_tieng_viet_lao',
                ]
              : [
                  `${column}_lo`,
                  `${column}_lao`,
                  `${column}_tieng_lao`,
                ];
          const laoValue = laoColumns
            .map((laoColumn) => row[laoColumn])
            .find(
              (value) => typeof value === 'string' && value.trim() !== '',
            );
          return [
            [`${field}_en`, row[`${column}_en`]],
            [`${field}_lo`, laoValue],
          ];
        }),
      ),
    };
  }

  private asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException('Chưa cấu hình DB_PASSWORD.');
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

  private quoteIdentifier(value: string): string {
    return `"${value.replaceAll('"', '""')}"`;
  }
}
