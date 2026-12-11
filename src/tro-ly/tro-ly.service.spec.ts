import { Test, TestingModule } from '@nestjs/testing';
import type { MapPlace } from '../ban-do/ban-do.service.js';
import { MapCatalogService } from '../ban-do/map-catalog.service.js';
import { TourismAssistantService } from './tro-ly.service.js';

describe('TourismAssistantService', () => {
  let service: TourismAssistantService;
  let getCatalog: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const places: MapPlace[] = [
      {
        id: '854',
        source: 'database',
        group: 'destinations',
        name: 'Khu di tích Kim Liên',
        description: 'Khu di tích lịch sử tại quê hương Chủ tịch Hồ Chí Minh.',
        address: 'Xóm Làng Sen, xã Kim Liên, huyện Nam Đàn',
        lat: 18.6815,
        lng: 105.5662,
        imageUrl: null,
        type: 'Di tích lịch sử',
        status: 'Đang hiển thị',
        details: [
          { label: 'Giá vé', value: 'Miễn phí' },
          { label: 'Số điện thoại', value: '0238 123 456' },
        ],
        contentSections: [
          {
            key: 'lich_su',
            title: 'Lịch sử',
            value: 'Di tích gắn với quê hương Chủ tịch Hồ Chí Minh.',
          },
        ],
      },
      {
        id: '855',
        source: 'database',
        group: 'destinations',
        name: 'Vườn quốc gia Pù Mát',
        description: 'Khu bảo tồn thiên nhiên và đa dạng sinh học.',
        address: 'Huyện Con Cuông, tỉnh Nghệ An',
        lat: 19.0,
        lng: 104.7,
        imageUrl: null,
        type: 'Du lịch sinh thái',
        status: 'Đang hiển thị',
        details: [],
        contentSections: [],
      },
      {
        id: 'festival:25',
        source: 'festivals',
        group: 'events',
        name: 'Lễ hội Cầu Ngư Cửa Lò',
        description: 'Lễ rước và nghi thức cầu ngư tại Cửa Lò.',
        address: 'Phường Cửa Lò',
        lat: null,
        lng: null,
        imageUrl: null,
        type: 'Lễ hội',
        status: 'Đang hiển thị',
        details: [],
        contentSections: [],
      },
      {
        id: '856',
        source: 'database',
        group: 'destinations',
        name: 'Đền Chung Sơn',
        description: 'Đền thờ gia tiên Chủ tịch Hồ Chí Minh.',
        address: 'Xã Kim Liên, huyện Nam Đàn, Nghệ An',
        lat: 18.68,
        lng: 105.57,
        imageUrl: null,
        type: 'Công trình tâm linh',
        status: 'Đang hiển thị',
        details: [],
        contentSections: [],
      },
      {
        id: 'event:nam-dan',
        source: 'cultural-events',
        group: 'events',
        name: 'Ngày hội làng Sen',
        description: 'Chương trình lễ hội tại Nam Đàn.',
        address: 'Huyện Nam Đàn, Nghệ An',
        lat: null,
        lng: null,
        imageUrl: null,
        type: 'Sự kiện',
        status: 'Đang hiển thị',
        details: [],
        contentSections: [],
      },
      {
        id: 'service:nam-dan',
        source: 'accommodation',
        group: 'services',
        name: 'Nhà nghỉ Nam Đàn',
        description: 'Cơ sở lưu trú tại địa phương.',
        address: 'Thị trấn Nam Đàn, Nghệ An',
        lat: null,
        lng: null,
        imageUrl: null,
        type: 'Lưu trú',
        status: 'Đang hiển thị',
        details: [],
        contentSections: [],
      },
    ];
    getCatalog = vi.fn().mockResolvedValue({ places, failures: [] });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TourismAssistantService,
        { provide: MapCatalogService, useValue: { getCatalog } },
      ],
    }).compile();

    service = module.get(TourismAssistantService);
  });

  it('answers from matching CSDL records and includes their detail links', async () => {
    await expect(
      service.answer('Khu di tích Kim Liên ở đâu?', 'short'),
    ).resolves.toMatchObject({
      answer: expect.stringContaining(
        'Xóm Làng Sen, xã Kim Liên, huyện Nam Đàn',
      ),
      sources: [
        {
          id: '854',
          name: 'Khu di tích Kim Liên',
          url: '/chi-tiet/854',
        },
      ],
    });
    expect(getCatalog).toHaveBeenCalledTimes(1);
  });

  it('uses matching database details for entrance-fee questions', async () => {
    const reply = await service.answer(
      'Giá vé tham quan Khu di tích Kim Liên là bao nhiêu?',
      'short',
    );

    expect(reply.answer).toContain('Giá vé: Miễn phí');
  });

  it('matches contact questions to the relevant database field', async () => {
    const reply = await service.answer(
      'Số điện thoại Khu di tích Kim Liên là gì?',
    );

    expect(reply.answer).toContain('Số điện thoại: 0238 123 456');
    expect(reply.answer).not.toContain('Giới thiệu:');
  });

  it('states when the requested detail is missing instead of returning unrelated text', async () => {
    const reply = await service.answer('Giá vé Vườn quốc gia Pù Mát bao nhiêu?');

    expect(reply.sources).toMatchObject([
      { id: '855', name: 'Vườn quốc gia Pù Mát' },
    ]);
    expect(reply.answer).toContain('CSDL hiện chưa có thông tin "giá vé"');
    expect(reply.answer).not.toContain('Khu bảo tồn thiên nhiên');
  });

  it('returns all available record facts when a user asks for a place in detail', async () => {
    const reply = await service.answer(
      'Thông tin chi tiết Khu di tích Kim Liên',
    );

    expect(reply.answer).toContain(
      'Lịch sử: Di tích gắn với quê hương Chủ tịch Hồ Chí Minh.',
    );
    expect(reply.answer).toContain('Giá vé: Miễn phí');
    expect(reply.answer).toContain(
      'Địa chỉ: Xóm Làng Sen, xã Kim Liên, huyện Nam Đàn',
    );
  });

  it('finds records by a broad tourism category', async () => {
    const reply = await service.answer('Có lễ hội nào ở Nghệ An?', 'short');

    expect(reply.sources).toMatchObject([
      { id: 'festival:25', name: 'Lễ hội Cầu Ngư Cửa Lò' },
    ]);
  });

  it('lists only names for every matching locality record without limiting its category or result count', async () => {
    const reply = await service.answer('Nam Đàn đi du lịch ở đâu?');

    expect(reply.sources.map(({ id }) => id).sort()).toEqual(
      ['854', '856', 'event:nam-dan', 'service:nam-dan'].sort(),
    );
    expect(reply.sources).not.toContainEqual(
      expect.objectContaining({ id: '855' }),
    );
    expect(reply.answer).toContain('Khu di tích Kim Liên');
    expect(reply.answer).toContain('Đền Chung Sơn');
    expect(reply.answer).toContain('Ngày hội làng Sen');
    expect(reply.answer).toContain('Nhà nghỉ Nam Đàn');
    expect(reply.answer).not.toContain('Giá vé:');
    expect(reply.answer).not.toContain('Địa chỉ:');
    expect(reply.answer).not.toContain('Di tích lịch sử');
  });

  it('does not invent information when no record matches', async () => {
    const reply = await service.answer('Cách làm bánh mì là gì?');

    expect(reply.sources).toEqual([]);
    expect(reply.answer).toContain('chưa tìm thấy thông tin phù hợp');
  });

  it('answers in English from English catalog records', async () => {
    getCatalog.mockResolvedValue({
      places: [
        {
          id: '854',
          source: 'database',
          group: 'destinations',
          name: 'Kim Lien Historical Site',
          description: 'A historical site in Nghe An.',
          address: 'Kim Lien Commune, Nghe An',
          lat: 18.6815,
          lng: 105.5662,
          imageUrl: null,
          type: 'Cultural heritage',
          status: null,
          details: [],
          contentSections: [],
        },
      ],
      failures: [],
    });

    const reply = await service.answer(
      'Where is Kim Lien Historical Site?',
      'short',
      'en',
    );

    expect(reply.answer).toContain('Based on your tourism database');
    expect(reply.answer).toContain('Address: Kim Lien Commune, Nghe An');
    expect(reply.sources[0]).toMatchObject({
      name: 'Kim Lien Historical Site',
    });
    expect(getCatalog).toHaveBeenCalledWith('en');
  });
});
