import {
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MapCatalogService } from './ban-do-danh-muc-dich-vu.js';

describe('MapCatalogService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function createService(
    rows: Record<string, unknown>[],
    config = new ConfigService({
      DB_PASSWORD: 'unit-test',
      TEST_DB_SCHEMA: 'public',
    }),
  ) {
    const service = new MapCatalogService(config);
    const query = vi.fn(async (_sql: string, _values?: unknown[]) => ({
      rows,
      rowCount: rows.length,
    }));
    Reflect.set(service, 'pool', { query, end: vi.fn() });
    return { service, query };
  }

  it('returns destination image URLs normalized like the public map catalog', async () => {
    const { service, query } = createService([
      {
        id: '4289',
        name: 'Eo Gio',
        imageUrl: '/api/media/drive/AbCdEf1234567890',
      },
      {
        id: '4282',
        name: 'Bảo tàng Nghệ An',
        imageUrl: '/media-files/destinations/museum.jpg',
      },
      { id: '1199', name: 'Bảo tàng Nghệ An', imageUrl: null },
    ]);

    await expect(service.getDestinationImages()).resolves.toEqual([
      {
        id: '4289',
        name: 'Eo Gio',
        imageUrl: '/api/public/destinations/4289/image',
      },
      {
        id: '4282',
        name: 'Bảo tàng Nghệ An',
        imageUrl: '/media-files/destinations/museum.jpg',
      },
      { id: '1199', name: 'Bảo tàng Nghệ An', imageUrl: null },
    ]);
    expect(query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."thuc_the_diem_den" e',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'thuc_the_diem_den'",
    );
  });

  it('builds map places from PostgreSQL rows and their media records', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { service, query } = createService([
      {
        id: '854',
        source: 'database',
        group: 'destinations',
        sourceLabel: 'CSDL dự án',
        code: 'API-VHTTDL-DS-42',
        name: 'Khu di tích Kim Liên',
        englishName: null,
        parentName: 'Khu di tích Kim Liên',
        category: 'Di tích văn hóa',
        level: 'point',
        address: 'Xóm Làng Sen, xã Kim Liên',
        latitude: '18.6815',
        longitude: '105.5662',
        summary: 'Di tích lịch sử.',
        history: 'Lịch sử địa điểm.',
        highlight: 'Giá trị nổi bật.',
        bestTime: 'Quanh năm',
        seasonDescription: 'Cảnh sắc đẹp quanh năm.',
        photoSpots: 'Bờ hồ, vườn cây.',
        seasonalActivities: 'Ngắm hoa mùa xuân.',
        weatherNotes: 'Mang áo khoác vào sáng sớm.',
        active: true,
        imageUrl: '/api/media/drive/AbCdEf1234567890',
        images: [
          '/api/media/drive/AbCdEf1234567890',
          '/api/media/drive/QwErTy1234567890',
          '/api/media/drive/QwErTy1234567890',
          'javascript:alert(1)',
        ],
        coverImages: [
          '/api/media/drive/QwErTy1234567890',
          'javascript:alert(1)',
        ],
        media: [
          {
            id: '901',
            type: 'video',
            title: 'Video địa điểm',
            url: '/media-files/video/API-VHTTDL-DS-42--Khu-di-tich-Kim-Lien.mp4',
            thumbnail: null,
          },
          {
            id: '902',
            type: 'audio',
            title: 'Thuyết minh',
            url: '/api/media/drive/ZyXwVu9876543210',
            thumbnail: null,
          },
        ],
        sectionImages: [
          {
            id: '21',
            sectionKey: 'lich_su_hinh_thanh',
            url: '/media-files/locations/history.jpg',
          },
          {
            id: '24',
            sectionKey: 'lich_su_hinh_thanh',
            paragraphIndex: 1,
            url: '/media-files/locations/history-continued.jpg',
          },
          {
            id: '22',
            sectionKey: 'invalid key',
            url: '/media-files/locations/invalid.jpg',
          },
          {
            id: '23',
            sectionKey: 'gia_tri_noi_bat',
            url: 'javascript:alert(1)',
          },
          {
            id: '25',
            sectionKey: 'gia_tri_noi_bat',
            paragraphIndex: -1,
            url: '/media-files/locations/invalid-paragraph.jpg',
          },
        ],
        sectionMedia: [
          {
            id: '21',
            type: 'image',
            sectionKey: 'lich_su_hinh_thanh',
            url: '/media-files/locations/history.jpg',
            thumbnail: null,
          },
          {
            id: '24',
            type: 'image',
            sectionKey: 'lich_su_hinh_thanh',
            paragraphIndex: 1,
            url: '/media-files/locations/history-continued.jpg',
            thumbnail: null,
          },
          {
            id: '26',
            type: 'video',
            sectionKey: 'lich_su_hinh_thanh',
            paragraphIndex: 2,
            url: '/api/public/media/drive/VdEfGh1234567890',
            thumbnail: '/media-files/locations/video-thumbnail.jpg',
          },
          {
            id: '27',
            type: 'audio',
            sectionKey: 'lich_su_hinh_thanh',
            url: '/api/public/media/drive/AuDiO1234567890',
            thumbnail: null,
          },
        ],
      },
      {
        id: '855',
        source: 'database',
        group: 'destinations',
        sourceLabel: 'CSDL dự án',
        code: 'LOCAL-855',
        name: 'Địa điểm chưa định vị',
        englishName: null,
        parentName: null,
        category: 'Di tích văn hóa',
        level: 'point',
        address: null,
        latitude: null,
        longitude: null,
        summary: null,
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: '/media-files/locations/single.jpg',
      },
    ]);

    await expect(service.getCatalog()).resolves.toMatchObject({
      failures: [],
      places: [
        {
          id: '854',
          source: 'database',
          sourceLabel: 'CSDL dự án',
          group: 'destinations',
          name: 'Khu di tích Kim Liên',
          description: 'Di tích lịch sử.',
          address: 'Xóm Làng Sen, xã Kim Liên',
          lat: 18.6815,
          lng: 105.5662,
          imageUrl: '/api/public/media/drive/QwErTy1234567890',
          bestTime: 'Quanh năm',
          seasonDescription: 'Cảnh sắc đẹp quanh năm.',
          photoSpots: 'Bờ hồ, vườn cây.',
          seasonalActivities: 'Ngắm hoa mùa xuân.',
          weatherNotes: 'Mang áo khoác vào sáng sớm.',
          images: [
            '/api/public/media/drive/AbCdEf1234567890',
            '/api/public/media/drive/QwErTy1234567890',
          ],
          coverImages: ['/api/public/media/drive/QwErTy1234567890'],
          media: [
            {
              id: '901',
              type: 'video',
              title: 'Video địa điểm',
              url: '/media-files/video/API-VHTTDL-DS-42--Khu-di-tich-Kim-Lien.mp4',
              thumbnail: null,
            },
            {
              id: '902',
              type: 'audio',
              title: 'Thuyết minh',
              url: '/api/public/media/drive/ZyXwVu9876543210',
              thumbnail: null,
            },
          ],
          sectionImages: [
            {
              id: '21',
              sectionKey: 'lich_su_hinh_thanh',
              paragraphIndex: 0,
              url: '/media-files/locations/history.jpg',
            },
            {
              id: '24',
              sectionKey: 'lich_su_hinh_thanh',
              paragraphIndex: 1,
              url: '/media-files/locations/history-continued.jpg',
            },
          ],
          sectionMedia: [
            {
              id: '21',
              type: 'image',
              sectionKey: 'lich_su_hinh_thanh',
              paragraphIndex: 0,
              url: '/media-files/locations/history.jpg',
              thumbnail: null,
            },
            {
              id: '24',
              type: 'image',
              sectionKey: 'lich_su_hinh_thanh',
              paragraphIndex: 1,
              url: '/media-files/locations/history-continued.jpg',
              thumbnail: null,
            },
            {
              id: '26',
              type: 'video',
              sectionKey: 'lich_su_hinh_thanh',
              paragraphIndex: 2,
              url: '/api/public/media/drive/VdEfGh1234567890',
              thumbnail: '/media-files/locations/video-thumbnail.jpg',
            },
          ],
          details: expect.arrayContaining([
            { label: 'Mã hồ sơ', value: 'API-VHTTDL-DS-42' },
            { label: 'Lịch sử', value: 'Lịch sử địa điểm.' },
          ]),
        },
        {
          id: '855',
          lat: null,
          lng: null,
          imageUrl: '/media-files/locations/single.jpg',
          images: ['/media-files/locations/single.jpg'],
        },
      ],
    });

    expect(query).toHaveBeenCalledOnce();
    expect(query.mock.calls[0]?.[0]).toContain(
      'WITH destination_rows AS MATERIALIZED',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'FROM destination_rows e',
    );
    expect(query.mock.calls[0]?.[0]).toContain('FROM "public"."media" m');
    expect(query.mock.calls[0]?.[0]).toContain('detail-section');
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.loai_media IN ('image', 'video')",
    );
    expect(query.mock.calls[0]?.[0]).toContain("'id', m.id::text");
    expect(query.mock.calls[0]?.[0]).toContain(
      'm.ma_thuc_the IN (e.id::text, e.ma_thuc_the)',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "NULLIF(BTRIM(m.duong_dan_file), '')",
    );
    const catalogSql = query.mock.calls[0]?.[0] ?? '';
    expect(catalogSql).toContain(
      "e.localized_json->>'mo_ta_thoi_diem_tham_quan'",
    );
    expect(catalogSql).toContain("e.localized_json->>'diem_chup_anh_dep'");
    expect(catalogSql).toContain("e.localized_json->>'hoat_dong_theo_mua'");
    expect(catalogSql).toContain("e.localized_json->>'luu_y_thoi_tiet'");
    expect(catalogSql).toContain(
      "ORDER BY CASE WHEN catalog.id ~ '^[0-9]+$' THEN catalog.id::numeric ELSE 0 END DESC",
    );
    expect(catalogSql).not.toMatch(
      /\be\.(?:mo_ta_thoi_diem_tham_quan|diem_chup_anh_dep|hoat_dong_theo_mua|luu_y_thoi_tiet)\b/,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not insert source comments into the PostgreSQL catalog query', async () => {
    const { service, query } = createService([]);

    await service.getCatalog();

    expect(query.mock.calls[0]?.[0]).not.toMatch(/^\s*\/\//mu);
    expect(query.mock.calls[0]?.[0]).toContain(
      'ELSE e.dia_chi_hien_hanh END AS address',
    );
  });

  it('keeps public panorama URLs for destination covers and galleries', async () => {
    const panoramaUrl = '/api/public/panoramas/360/42/image';
    const { service, query } = createService([
      {
        id: '42',
        source: 'database',
        group: 'destinations',
        name: 'Đền Ngọc Huy',
        active: true,
        imageUrl: panoramaUrl,
        images: [panoramaUrl],
      },
    ]);

    await expect(service.getCatalog()).resolves.toMatchObject({
      places: [
        {
          imageUrl: panoramaUrl,
          images: [panoramaUrl],
        },
      ],
    });
    expect(query.mock.calls[0]?.[0]).toContain(
      "'/api/public/panoramas/360/' || m.id::text || '/image'",
    );
  });

  it('includes festival and cultural-event records in the events group', async () => {
    const { service, query } = createService([
      {
        id: 'festival:/api/v1/le-hoi-van-hoa/public:76',
        source: 'festivals',
        group: 'events',
        sourceLabel: 'Lễ hội Nghệ An',
        code: 'API-VHTTDL-LH-76',
        name: 'Lễ hội thử nghiệm',
        englishName: null,
        parentName: null,
        category: 'Lễ hội',
        level: 'Hồ sơ lễ hội',
        address: 'Xã Kim Liên',
        latitude: null,
        longitude: null,
        summary: 'Mô tả lễ hội.',
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: '/api/media/drive/AbCdEf1234567890',
      },
      {
        id: 'cultural-event:76',
        source: 'cultural-events',
        group: 'events',
        sourceLabel: 'Sự kiện văn hóa Nghệ An',
        code: 'API-VHTTDL-SK-76',
        name: 'Sự kiện thử nghiệm',
        englishName: null,
        parentName: null,
        category: 'Sự kiện văn hóa',
        level: 'Hồ sơ sự kiện',
        address: 'Thành phố Vinh',
        latitude: '18.6719',
        longitude: '105.6694',
        summary: 'Mô tả sự kiện.',
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: '/api/media/drive/QwErTy1234567890',
      },
    ]);

    await expect(service.getCatalog()).resolves.toMatchObject({
      places: [
        {
          id: 'festival:/api/v1/le-hoi-van-hoa/public:76',
          source: 'festivals',
          group: 'events',
          type: 'Lễ hội',
          address: 'Xã Kim Liên',
          description: 'Mô tả lễ hội.',
          imageUrl: '/api/public/events/image?source=festivals&id=76',
        },
        {
          id: 'cultural-event:76',
          source: 'cultural-events',
          group: 'events',
          type: 'Sự kiện văn hóa',
          address: 'Thành phố Vinh',
          lat: 18.6719,
          lng: 105.6694,
          description: 'Mô tả sự kiện.',
          imageUrl:
            '/api/public/events/image?source=cultural-events&id=76',
        },
      ],
    });
    expect(query).toHaveBeenCalledOnce();
    expect(query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."vhttdl_le_hoi" h',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."vhttdl_su_kien_van_hoa" e',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'vhttdl_le_hoi'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'vhttdl_su_kien_van_hoa'",
    );
  });

  it('uses database coordinates without calling a geocoder', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { service } = createService([
      {
        id: 854,
        code: 'LOCAL-854',
        name: 'Khu di tích Kim Liên',
        englishName: null,
        parentName: null,
        category: 'Di tích văn hóa',
        level: 'point',
        address: 'Xã Kim Liên',
        latitude: '18.6815',
        longitude: '105.5662',
        summary: null,
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: null,
      },
    ]);

    await service.getCatalog();

    await expect(service.locatePlace('854')).resolves.toEqual({
      lat: 18.6815,
      lng: 105.5662,
      displayName: 'Xã Kim Liên',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('geocodes an address loaded from the database when coordinates are missing', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            lat: '18.801',
            lon: '105.510',
            addresstype: 'village',
            display_name: 'Kim Liên, Nam Đàn, Nghệ An, Việt Nam',
          },
        ]),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const { service } = createService([
      {
        id: 12,
        code: 'LOCAL-12',
        name: 'Điểm du lịch',
        englishName: null,
        parentName: null,
        category: 'Du lịch',
        level: 'point',
        address: 'Xã Kim Liên, Nam Đàn',
        latitude: null,
        longitude: null,
        summary: null,
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: null,
      },
    ]);
    await service.getCatalog();

    await expect(service.locatePlace('12')).resolves.toEqual({
      lat: 18.801,
      lng: 105.51,
      displayName: 'Kim Liên, Nam Đàn, Nghệ An, Việt Nam',
    });
    await service.locatePlace('12');
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('does not geocode missing database addresses or unknown place IDs', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { service } = createService([
      {
        id: 13,
        code: 'LOCAL-13',
        name: 'Địa điểm chưa định vị',
        englishName: null,
        parentName: null,
        category: 'Du lịch',
        level: 'point',
        address: null,
        latitude: null,
        longitude: null,
        summary: null,
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: null,
      },
    ]);
    await service.getCatalog();

    expect(() => service.locatePlace('13')).toThrow(BadRequestException);
    expect(() => service.locatePlace('unknown')).toThrow(NotFoundException);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns artifacts, amenities, and notable people linked to a place and its descendants', async () => {
    const records = {
      artifacts: [
        {
          code: 'OB-01',
          name: 'Wooden bed',
          latitude: '18.68162000',
          longitude: '105.56631000',
          areaName: 'Father’s house',
          category: 'Furniture',
          period: '19th century',
          material: 'Wood',
          size: null,
          condition: null,
          location: null,
          description: null,
          historicalValue: null,
          culturalValue: null,
          artisticValue: null,
          relatedFigures: null,
          relatedEvents: null,
          conservation: null,
          photoPermission: null,
          displayPermission: null,
          dataSource: 'Kim Lien Site Management Board',
          confidence: 'Official',
          imageUrl: '/api/media/drive/1rl5eeI4fIRXcUjSQ2FThNXigPYkVklUk',
          imageCaption:
            'User-provided reference photo for the wooden daybed; not verified as the artifact at Kim Lien Complex.',
          imageAttribution: 'CC0 1.0; Source: https://commons.wikimedia.org/wiki/File:Daybed_MET_12077.jpg',
          images: [
            {
              url: '/api/media/drive/1rl5eeI4fIRXcUjSQ2FThNXigPYkVklUk',
              caption:
                'User-provided reference photo for the wooden daybed; not verified as the artifact at Kim Lien Complex.',
              attribution:
                'CC0 1.0; Source: https://commons.wikimedia.org/wiki/File:Daybed_MET_12077.jpg',
            },
          ],
        },
      ],
      amenities: [
        {
          code: 'AM-01',
          name: 'Parking',
          latitude: '18.6809000',
          longitude: '105.5651000',
          areaName: 'Sen Village',
          category: 'Parking area',
          location: 'Main entrance',
          status: 'Open',
          hours: null,
          free: null,
          price: null,
          capacity: null,
          accessibility: null,
          operator: null,
          phone: null,
          notes: null,
          equipment: null,
          qualityStandard: null,
          technicalDetails: null,
          paymentMethods: null,
          signage: null,
          specialNotes: null,
          dataSource: 'Kim Lien Site Management Board',
          confidence: 'Official',
          imageUrl: '/api/media/drive/1jesLwaWN-JOmf1ZA-OqO58yy6ME8sCnz',
          imageCaption:
            'User-provided reference photo for a parking area; not verified as the facility at this destination.',
          imageAttribution: 'CC0 1.0; Source: https://commons.wikimedia.org/wiki/File:Park_and_Ride_lot,_Framingham_MA,_2025-11-19.jpg',
          images: [
            {
              url: '/api/media/drive/1jesLwaWN-JOmf1ZA-OqO58yy6ME8sCnz',
              caption:
                'User-provided reference photo for a parking area; not verified as the facility at this destination.',
              attribution:
                'CC0 1.0; Source: https://commons.wikimedia.org/wiki/File:Park_and_Ride_lot,_Framingham_MA,_2025-11-19.jpg',
            },
          ],
        },
      ],
      figures: [
        {
          code: 'DN-HO-CHI-MINH',
          name: 'Chủ tịch Hồ Chí Minh',
          nameEn: 'Ho Chi Minh',
          areaName: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc',
          birthName: 'Nguyễn Sinh Cung',
          alternateNames: 'Nguyễn Tất Thành; Nguyễn Ái Quốc',
          role: 'Nhà cách mạng, lãnh tụ',
          title: 'Anh hùng giải phóng dân tộc, danh nhân văn hóa',
          period: '1890–1969',
          birthDate: '19/05/1890',
          deathDate: '02/09/1969',
          hometown: 'Nam Đàn, Nghệ An',
          birthplace: 'Hoàng Trù, Kim Liên, Nam Đàn, Nghệ An',
          burialPlace: 'Lăng Chủ tịch Hồ Chí Minh, Hà Nội',
          biography: 'Nhà cách mạng Việt Nam.',
          achievements: null,
          regionalContribution: 'Gắn với tuổi thơ và quê hương Kim Liên.',
          thought: null,
          works: null,
          family: 'Con của Nguyễn Sinh Sắc.',
          memorialSites: 'Khu di tích Kim Liên.',
          dataSource: 'https://vi.wikipedia.org/wiki/H%E1%BB%93_Ch%C3%AD_Minh',
          confidence: 'Thông tin cần được đơn vị quản lý di tích xác nhận.',
          imageUrl: '/images/danh-nhan/ho-chi-minh-1946.jpg',
          imageCaption: 'Hồ Chí Minh, khoảng năm 1946',
          imageAttribution: 'Public domain; https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_1946.jpg',
          images: [
            {
              url: '/images/danh-nhan/ho-chi-minh-1946.jpg',
              caption: 'Hồ Chí Minh, khoảng năm 1946',
              attribution: 'Public domain; https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_1946.jpg',
            },
          ],
        },
      ],
    };
    const { service, query } = createService([{ placeFound: true, ...records }]);

    await expect(service.getPlaceRecords('42', 'lo')).resolves.toEqual(records);

    expect(query).toHaveBeenCalledOnce();
    expect(query.mock.calls[0]?.[0]).toContain('WITH RECURSIVE');
    expect(query.mock.calls[0]?.[0]).toContain('chi_tiet_tien_ich');
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'hien_vat'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'tien_ich'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "'latitude', artifact.vi_do::text",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "'longitude', artifact.kinh_do::text",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "'latitude', detail.vi_do::text",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "'longitude', detail.kinh_do::text",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      'FROM "public"."danh_nhan" figure',
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "m.doi_tuong_loai = 'danh_nhan'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "to_jsonb(figure)->>'ten_chinh_thuc_lo'",
    );
    expect(query.mock.calls[0]?.[0]).not.toContain(
      "NULLIF(to_jsonb(figure)->>'ten_chinh_thuc', '')",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "to_jsonb(figure_detail)->>'tom_tat_tieu_su_lo'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "to_jsonb(artifact)->>'ten_hien_vat_lo'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "to_jsonb(detail)->>'vi_tri_cu_the_lo'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "to_jsonb(mi)->>'tieu_de_lo'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "to_jsonb(figure_media)->>'tieu_de_lo'",
    );
    expect(query.mock.calls[0]?.[0]).toContain('SELECT DISTINCT ON');
    expect(query.mock.calls[0]?.[0]).toContain('artifact_area.ma_thuc_the');
    expect(query.mock.calls[0]?.[0]).toContain('LIMIT 1');
    expect(query.mock.calls[0]?.[1]).toEqual(['42', 'lo']);
  });

  it('rejects blank and unknown place IDs when loading related records', async () => {
    const { service, query } = createService([
      { placeFound: false, artifacts: [], amenities: [], figures: [] },
    ]);

    await expect(service.getPlaceRecords('  ')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.getPlaceRecords('unknown')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(query).toHaveBeenCalledOnce();
  });

  it('requires the project database password', async () => {
    const config = new ConfigService({});
    const service = new MapCatalogService(config);

    await expect(service.getCatalog()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('queries and returns English columns when English is selected', async () => {
    const { service, query } = createService([
      {
        id: '854',
        source: 'database',
        group: 'destinations',
        sourceLabel: 'Project database',
        code: 'LOCAL-854',
        name: 'Kim Lien Relic Site',
        parentName: null,
        category: 'Cultural heritage',
        level: 'point',
        address: 'Kim Lien Commune',
        latitude: null,
        longitude: null,
        summary: null,
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: null,
        entityContent: {
          mo_ta_chung: 'An English introduction.',
          lich_su: null,
        },
      },
    ]);

    await expect(service.getCatalog('en')).resolves.toMatchObject({
      places: [
        {
          name: 'Kim Lien Relic Site',
          type: 'Cultural heritage',
          address: 'Kim Lien Commune',
          contentSections: [
            {
              key: 'mo_ta_chung',
              title: 'Introduction',
              value: 'An English introduction.',
            },
          ],
        },
      ],
    });
    expect(query.mock.calls[0]?.[1]).toEqual(['en']);
  });

  it('queries and returns Lao destination content when Lao is selected', async () => {
    const laoName = 'ພິພິທະພັນແຂວງງະແອນ';
    const laoDescription = 'ຄຳອະທິບາຍສະຖານທີ່';
    const { service, query } = createService([
      {
        id: '4282',
        source: 'database',
        group: 'destinations',
        sourceLabel: 'CSDL dự án',
        code: 'LOCAL-4282',
        name: laoName,
        parentName: null,
        category: null,
        level: null,
        address: null,
        latitude: null,
        longitude: null,
        summary: laoDescription,
        history: null,
        highlight: null,
        bestTime: null,
        active: true,
        imageUrl: null,
        entityContent: { mo_ta_chung: laoDescription },
      },
    ]);

    await expect(service.getCatalog('lo')).resolves.toMatchObject({
      places: [
        {
          name: laoName,
          description: laoDescription,
          contentSections: [
            {
              key: 'mo_ta_chung',
              value: laoDescription,
            },
          ],
        },
      ],
    });
    expect(query.mock.calls[0]?.[0]).toContain(
      "e.localized_json->>'ten_tieng_lao'",
    );
    expect(query.mock.calls[0]?.[0]).toContain(
      "e.localized_json->>'mo_ta_chung_lo'",
    );
    expect(query.mock.calls[0]?.[0]).not.toContain(
      "NULLIF(e.localized_json->>'ten_tieng_viet', '')",
    );
    expect(query.mock.calls[0]?.[0]).toContain("to_jsonb(d)->>'noi_dung_lo'");
    expect(query.mock.calls[0]?.[0]).toContain("to_jsonb(h)->>'ten_le_hoi_lo'");
    expect(query.mock.calls[0]?.[0]).toContain("to_jsonb(e)->>'ten_su_kien_lo'");
    expect(query.mock.calls[0]?.[1]).toEqual(['lo']);
  });
});
