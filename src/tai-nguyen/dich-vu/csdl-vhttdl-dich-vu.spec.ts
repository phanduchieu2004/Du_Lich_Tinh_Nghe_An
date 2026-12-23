import { ConfigService } from '@nestjs/config';
import { BilingualContentService } from '../../ngon-ngu/ngon-ngu-dich-vu.js';
import { CsdlVhttdlService } from './csdl-vhttdl-dich-vu.js';

describe('CsdlVhttdlService', () => {
  let service: CsdlVhttdlService;

  beforeEach(() => {
    service = new CsdlVhttdlService(
      new ConfigService({
        DB_PASSWORD: 'unit-test',
        TEST_DB_SCHEMA: 'public',
      }),
    );
    Reflect.set(service, 'pool', {
      query: vi.fn(async (sql: string) => {
        if (sql.includes('vhttdl_le_hoi')) {
          return {
            rows: [
              {
                id: 23,
                ten_le_hoi: 'Ngày hội Văn hóa',
                raw_data: {},
              },
            ],
          };
        }
        return { rows: [] };
      }),
      end: vi.fn(),
    });
  });

  it('reads the PostgreSQL festival snapshot', async () => {
    await expect(service.getTraditionalFestivals()).resolves.toEqual([
      { id: 23, tenLeHoi: 'Ngày hội Văn hóa' },
    ]);
  });

  it('passes sibling English columns through the public content mapping', async () => {
    const pool = Reflect.get(service, 'pool') as {
      query: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>;
    };
    pool.query = vi.fn(async () => ({
      rows: [
        {
          id: 24,
          ten_le_hoi: 'Lễ hội tiếng Việt',
          ten_le_hoi_en: 'English festival',
          noi_dung_chinh: 'Mô tả tiếng Việt',
          noi_dung_chinh_en: null,
          raw_data: { note: 'Ghi chú' },
          raw_data_en: { note: 'English note' },
        },
      ],
    }));

    const records = await service.getTraditionalFestivals();
    const localized = await new BilingualContentService().localizeRecords(
      'le-hoi',
      records,
      'en',
      ['tenLeHoi', 'noiDungChinh'],
    );

    expect(localized[0]).toMatchObject({
      tenLeHoi: 'English festival',
      noiDungChinh: null,
      note: 'English note',
      untranslatedFields: ['noiDungChinh'],
    });
  });

  it('passes sibling Lao columns and raw Lao content through the public mapping', async () => {
    const pool = Reflect.get(service, 'pool') as {
      query: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>;
    };
    pool.query = vi.fn(async () => ({
      rows: [
        {
          id: 25,
          ten_le_hoi: 'Lễ hội tiếng Việt',
          ten_le_hoi_lo: 'ບຸນປະເພນີ',
          noi_dung_chinh: 'Mô tả tiếng Việt',
          noi_dung_chinh_lao: 'ຄຳອະທິບາຍບຸນ',
          raw_data: { note: 'Ghi chú' },
          raw_data_lo: { note: 'ໝາຍເຫດ' },
        },
      ],
    }));

    const records = await service.getTraditionalFestivals();
    const localized = await new BilingualContentService().localizeRecords(
      'le-hoi',
      records,
      'lo',
      ['tenLeHoi', 'noiDungChinh'],
    );

    expect(localized[0]).toMatchObject({
      tenLeHoi: 'ບຸນປະເພນີ',
      noiDungChinh: 'ຄຳອະທິບາຍບຸນ',
      note: 'ໝາຍເຫດ',
      translationLanguage: 'lo',
      untranslatedFields: [],
    });
  });

  it('uses the public panorama image route for tourism and event covers', async () => {
    const queries: string[] = [];
    const pool = Reflect.get(service, 'pool') as {
      query: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>;
    };
    pool.query = vi.fn(async (sql: string) => {
      queries.push(sql);
      return { rows: [] };
    });

    await Promise.all([
      service.getTourismPlaces(),
      service.getTraditionalFestivals(),
      service.getCulturalEvents(),
    ]);

    expect(queries).toHaveLength(3);
    for (const sql of queries) {
      expect(sql).toContain(
        "'/api/public/panoramas/360/' || m.id::text || '/image'",
      );
    }
  });

  it('returns public tourism lists with the newest IDs first', async () => {
    const queries: string[] = [];
    const pool = Reflect.get(service, 'pool') as {
      query: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>;
    };
    pool.query = vi.fn(async (sql: string) => {
      queries.push(sql);
      return { rows: [] };
    });

    await Promise.all([
      service.getTourismPlaces(),
      service.getTraditionalFestivals(),
      service.getCulturalEvents(),
    ]);

    expect(queries).toHaveLength(3);
    expect(queries[0]).toContain('ORDER BY d.id DESC');
    expect(queries[1]).toContain('ORDER BY h.id DESC');
    expect(queries[2]).toContain('ORDER BY e.id DESC');
  });
});
