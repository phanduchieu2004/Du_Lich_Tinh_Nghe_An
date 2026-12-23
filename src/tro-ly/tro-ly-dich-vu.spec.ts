import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import type { MapPlace } from '../ban-do/ban-do-dich-vu.js';
import { MapCatalogService } from '../ban-do/ban-do-danh-muc-dich-vu.js';
import { TourismAssistantService } from './tro-ly-dich-vu.js';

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
        images: ['/media-files/kim-lien.jpg'],
        media: [
          {
            type: 'video',
            title: 'Video giới thiệu Kim Liên',
            url: '/media-files/kim-lien.mp4',
            thumbnail: '/media-files/kim-lien-thumb.jpg',
          },
        ],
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
        { provide: ConfigService, useValue: new ConfigService({}) },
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

  it('returns database images and video when asked for place media', async () => {
    const reply = await service.answer(
      'Cho tôi xem ảnh và video Khu di tích Kim Liên',
      'standard',
      'vi',
    );

    expect(reply.sources[0]?.media).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'image',
          url: '/media-files/kim-lien.jpg',
        }),
        expect.objectContaining({
          type: 'video',
          title: 'Video giới thiệu Kim Liên',
          url: '/media-files/kim-lien.mp4',
        }),
      ]),
    );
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

  it('creates a database-based itinerary draft with budget and moving segments', async () => {
    const reply = await service.answer(
      'Tạo cho tôi tour du lịch 2 ngày 2 đêm, ngân sách 10 triệu cho 2 người.',
      'detailed',
    );

    expect(reply.answer).toContain('lộ trình đề xuất từ CSDL');
    expect(reply.answer).toContain('Ngày 1');
    expect(reply.answer).toContain('Ngày 2');
    expect(reply.answer).toContain('Kiểm tra ngân sách');
    expect(reply.answer).toContain('xác nhận điểm xuất phát');
    expect(reply.itineraryPlans).toHaveLength(3);
    expect(reply.itineraryPlans?.[0]?.placeIds.length).toBeGreaterThan(0);
    expect(reply.sources.length).toBeGreaterThan(0);
  });

  it('asks for missing itinerary details instead of generating an incomplete tour', async () => {
    const reply = await service.answer(
      'Tạo cho tôi một tour du lịch.',
      'detailed',
    );

    expect(reply.answer).toContain('Bạn đi bao lâu');
    expect(reply.itineraryPlans).toBeUndefined();
    expect(reply.itineraryDraftStatus).toBe('collecting');
  });

  it('understands solo and family phrases with a requested number of stops', async () => {
    const soloReply = await service.answer(
      'Tạo 3 ngày 2 đêm, ngân sách 5 triệu, đi 1 mình, tham quan 6 điểm.',
      'detailed',
    );
    expect(soloReply.answer).toContain('1 người');
    expect(soloReply.itineraryPlans).toHaveLength(3);
    expect(soloReply.itineraryPlans![0].placeIds.length).toBeGreaterThan(0);
    expect(soloReply.itineraryPlans![0].placeIds.length).toBeLessThanOrEqual(6);

    const familyReply = await service.answer(
      'Lập tour 2 ngày 1 đêm, cùng gia đình, ngân sách 12 triệu, đi khoảng 4 điểm.',
      'detailed',
    );
    expect(familyReply.answer).toContain('4 người');
    expect(familyReply.itineraryPlans).toHaveLength(3);
  });

  it('sorts nearby destinations by distance and asks which place to view', async () => {
    getCatalog.mockResolvedValue({
      places: [
        {
          id: 'near-1',
          source: 'database',
          group: 'destinations',
          name: 'Bảo tàng Nghệ An',
          description: 'Bảo tàng văn hóa Nghệ An.',
          address: 'Thành phố Vinh',
          lat: 18.6714,
          lng: 105.6697,
          imageUrl: null,
          type: 'Di tích',
          status: 'Đang hiển thị',
          details: [],
          contentSections: [],
        },
        {
          id: 'near-2',
          source: 'database',
          group: 'destinations',
          name: 'Thành cổ Vinh',
          description: 'Di tích tại Thành phố Vinh.',
          address: 'Thành phố Vinh',
          lat: 18.677,
          lng: 105.67,
          imageUrl: null,
          type: 'Di tích',
          status: 'Đang hiển thị',
          details: [],
          contentSections: [],
        },
      ],
      failures: [],
    });

    const reply = await service.answer(
      'Gần Đại học Vinh du lịch ở đâu?',
      'standard',
    );

    expect(reply.sources.map(({ id }) => id)).toEqual([
      'near-1',
      'near-2',
    ]);
    expect(reply.answer).toContain('Bảo tàng Nghệ An');
    expect(reply.answer).toContain('Thành cổ Vinh');
    expect(reply.answer).toContain('Bạn muốn xem chi tiết địa điểm nào?');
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

  it('creates Vietnamese speech audio without relying on Windows voices', async () => {
    const speechFetch = vi.fn().mockResolvedValue(
      new Response(Uint8Array.from([255, 251, 68, 64]), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      }),
    );
    vi.stubGlobal('fetch', speechFetch);

    const reply = await service.synthesizeSpeech(
      'Khu di tích Kim Liên là điểm đến lịch sử.',
      'vi',
    );

    expect(reply.mimeType).toBe('audio/mpeg');
    expect(reply.audioBase64).toBeTruthy();
    expect(String(speechFetch.mock.calls[0][0])).toContain('tl=vi');
    vi.unstubAllGlobals();
  });

  it('uses Gemini only as a writer over supplied database records', async () => {
    const geminiFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: 'Bạn có thể tham quan Khu di tích Kim Liên theo thông tin trong CSDL.' }],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', geminiFetch);

    const geminiModule = await Test.createTestingModule({
      providers: [
        TourismAssistantService,
        { provide: MapCatalogService, useValue: { getCatalog } },
        {
          provide: ConfigService,
          useValue: new ConfigService({
            GEMINI_API_KEY: 'test-key',
            GEMINI_MODEL: 'gemini-test',
          }),
        },
      ],
    }).compile();
    const geminiService = geminiModule.get(TourismAssistantService);

    const reply = await geminiService.answer(
      'Khu di tích Kim Liên có gì đặc biệt?',
      'standard',
      'vi',
    );

    expect(reply.provider).toBe('gemini');
    expect(reply.answer).toContain('CSDL');
    expect(geminiFetch).toHaveBeenCalledTimes(1);
    expect(geminiFetch.mock.calls[0][1]?.headers).toMatchObject({
      'x-goog-api-key': 'test-key',
    });
    expect(String(geminiFetch.mock.calls[0][1]?.body)).toContain(
      'DATABASE RECORDS:',
    );
    vi.unstubAllGlobals();
  });

  it('suggests nearby scenic destinations excluding selected stops and optimizes route order', async () => {
    const reply = await service.suggestRouteDestinations({
      selectedPlaceIds: ['854'],
      profile: 'driving',
      theme: 'scenic',
      maxRadiusKm: 25,
      limit: 5,
      language: 'vi',
    });

    expect(reply.provider).toBe('database');
    expect(reply.suggestions.length).toBeGreaterThan(0);
    expect(reply.suggestions.some((item) => item.id === '854')).toBe(false);
    expect(reply.suggestions[0]?.id).toBe('856');
    expect(reply.suggestions[0]?.nearestStopId).toBe('854');
    expect(reply.suggestions[0]?.distanceKm).toBeLessThan(5);
    expect(reply.routeOptimization).toBeNull();
  });

  it('optimizes suboptimal multi-stop route ordering keeping the starting stop first', async () => {
    const reply = await service.suggestRouteDestinations({
      selectedPlaceIds: ['854', '855', '856'],
      profile: 'driving',
      theme: 'balanced',
      maxRadiusKm: 50,
      language: 'vi',
    });

    expect(reply.routeOptimization).not.toBeNull();
    expect(reply.routeOptimization?.orderedPlaceIds).toEqual([
      '854',
      '856',
      '855',
    ]);
    expect(reply.routeOptimization?.isAlreadyOptimal).toBe(false);
    expect(reply.routeOptimization?.savedDistanceKm).toBeGreaterThan(0);
    expect(reply.routeOptimization?.estimatedMinutes).toBeGreaterThan(0);
  });

  it('uses Gemini JSON route suggestions strictly bounded to supplied candidates', async () => {
    const geminiFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      summary: 'Tuyến điểm đẹp gần Khu di tích Kim Liên.',
                      picks: [
                        {
                          id: '856',
                          reason: 'Đền Chung Sơn nằm rất gần Kim Liên, cảnh quan trang nghiêm.',
                        },
                        {
                          id: 'hallucinated-id',
                          reason: 'Should be ignored.',
                        },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', geminiFetch);

    const geminiModule = await Test.createTestingModule({
      providers: [
        TourismAssistantService,
        { provide: MapCatalogService, useValue: { getCatalog } },
        {
          provide: ConfigService,
          useValue: new ConfigService({
            GEMINI_API_KEY: 'test-key',
            GEMINI_MODEL: 'gemini-test',
          }),
        },
      ],
    }).compile();
    const geminiService = geminiModule.get(TourismAssistantService);

    const reply = await geminiService.suggestRouteDestinations({
      selectedPlaceIds: ['854'],
      maxRadiusKm: 25,
      limit: 3,
      language: 'vi',
    });

    expect(reply.provider).toBe('gemini');
    expect(reply.summary).toContain('Kim Liên');
    expect(reply.suggestions[0]?.id).toBe('856');
    expect(reply.suggestions[0]?.reason).toContain('Đền Chung Sơn');
    expect(
      reply.suggestions.some((item) => item.id === 'hallucinated-id'),
    ).toBe(false);
    vi.unstubAllGlobals();
  });

  it('answers greetings and overview questions with full conversational Vietnamese sentences', async () => {
    const greeting = await service.answer('Xin chào bạn', 'standard', 'vi');
    expect(greeting.answer).toContain('Trợ lý ảo Du lịch Nghệ An');
    expect(greeting.answer).toContain('điểm đến');

    const overview = await service.answer(
      'Ở Nghệ An có bao nhiêu điểm du lịch?',
      'standard',
      'vi',
    );
    expect(overview.answer).toContain('cơ sở dữ liệu Du lịch Nghệ An');
    expect(overview.answer).toContain('Khu di tích Kim Liên');
    expect(overview.sources.length).toBeGreaterThan(0);
  });

  it('matches open-ended semantic tourism queries and writes natural lead-in with subject and predicate', async () => {
    const reply = await service.answer(
      'Muốn đi khám phá thiên nhiên sinh thái ở đâu đẹp?',
      'standard',
      'vi',
    );

    expect(reply.answer).toContain('Chào bạn');
    expect(reply.answer).toContain('Vườn quốc gia Pù Mát');
    expect(reply.answer).toContain('là điểm thuộc loại hình');
    expect(reply.sources.some((source) => source.id === '855')).toBe(true);
  });

  it('normalizes abbreviations and symbols for warmer spoken Vietnamese TTS', async () => {
    const speechFetch = vi.fn().mockResolvedValue(
      new Response(Uint8Array.from([255, 251, 68, 64]), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      }),
    );
    vi.stubGlobal('fetch', speechFetch);

    await service.synthesizeSpeech(
      '✦ Theo CSDL: 1. Kim Liên — 12 km, giá 50.000đ.',
      'vi',
      1,
    );

    const calledUrl = new URL(String(speechFetch.mock.calls[0][0]));
    const spokenQuery = calledUrl.searchParams.get('q') || '';
    expect(spokenQuery).toContain('cơ sở dữ liệu');
    expect(spokenQuery).toContain('ki lô mét');
    expect(spokenQuery).toContain('đồng');
    expect(spokenQuery).not.toContain('✦');
    vi.unstubAllGlobals();
  });

  it('suggests destinations near userLocation when no stop is selected and switches to selected stops once chosen', async () => {
    const nearMeReply = await service.suggestRouteDestinations({
      selectedPlaceIds: [],
      userLocation: { lat: 19.01, lng: 104.71 },
      profile: 'driving',
      theme: 'balanced',
      maxRadiusKm: 25,
      limit: 3,
      language: 'vi',
    });

    expect(nearMeReply.anchorMode).toBe('user-location');
    expect(nearMeReply.summary).toContain('vị trí hiện tại của bạn');
    expect(nearMeReply.suggestions.length).toBeGreaterThan(0);
    expect(nearMeReply.suggestions[0]?.id).toBe('855');
    expect(nearMeReply.suggestions[0]?.nearestStopName).toBe('vị trí của bạn');

    const nearSelectedReply = await service.suggestRouteDestinations({
      selectedPlaceIds: ['854'],
      userLocation: { lat: 19.01, lng: 104.71 },
      profile: 'driving',
      theme: 'balanced',
      maxRadiusKm: 25,
      limit: 3,
      language: 'vi',
    });

    expect(nearSelectedReply.anchorMode).toBe('selected');
    expect(nearSelectedReply.suggestions[0]?.id).toBe('856');
    expect(nearSelectedReply.suggestions[0]?.nearestStopName).toBe(
      'Khu di tích Kim Liên',
    );
  });
});
