import { Injectable } from '@nestjs/common';
import type { MapPlace } from '../ban-do/ban-do.service.js';
import { MapCatalogService } from '../ban-do/map-catalog.service.js';
import type { SiteLanguage } from '../ngon-ngu/ngon-ngu.service.js';

export type AssistantLength = 'short' | 'standard' | 'detailed';

export interface TourismAssistantSource {
  id: string;
  name: string;
  type: string | null;
  address: string | null;
  url: string;
}

export interface TourismAssistantReply {
  answer: string;
  sources: TourismAssistantSource[];
}

const CACHE_DURATION_MS = 60_000;
const STOP_WORDS = new Set([
  'ai',
  'an',
  'ban',
  'bao',
  'about',
  'and',
  'are',
  'can',
  'do',
  'for',
  'from',
  'how',
  'is',
  'near',
  'of',
  'please',
  'recommend',
  'the',
  'there',
  'what',
  'where',
  'which',
  'with',
  'cac',
  'co',
  'cho',
  'di',
  'dia',
  'du',
  'dau',
  'gi',
  'hay',
  'la',
  'lich',
  'minh',
  'mot',
  'nao',
  'nghe',
  'nhieu',
  'nhung',
  'o',
  'toi',
  'the',
  'tinh',
  've',
  'xin',
]);

const DETAIL_INTENTS: { terms: string[]; titles: string[] }[] = [
  {
    terms: [
      'gia ve',
      've vao',
      'phi tham quan',
      'chi phi',
      'admission',
      'ticket price',
      'entrance fee',
      'ticket',
      'price',
      'cost',
      'how much',
      'bao nhieu tien',
      'mat bao nhieu',
    ],
    titles: [
      'gia ve',
      'gia ve rieng',
      'phi tham quan',
      'admission',
      'ticket price',
      'entrance fee',
      'ticket',
    ],
  },
  {
    terms: [
      'gio mo cua',
      'thoi gian mo cua',
      'gio hoat dong',
      'opening hours',
      'open hours',
      'opening time',
    ],
    titles: [
      'gio hoat dong',
      'gio mo cua',
      'thoi gian mo cua',
      'opening hours',
      'opening time',
    ],
  },
  {
    terms: [
      'thoi gian tham quan',
      'tham quan bao lau',
      'visit duration',
      'how long',
    ],
    titles: [
      'thoi gian tham quan',
      'thoi luong tham quan',
      'visit duration',
    ],
  },
  {
    terms: [
      'thoi diem',
      'mua nao',
      'khi nao nen',
      'best time',
      'when to visit',
    ],
    titles: [
      'thoi diem',
      'mua',
      'best time to visit',
      'season description',
      'seasonal activities',
      'weather notes',
      'photo spots',
    ],
  },
  {
    terms: [
      'so dien thoai',
      'dien thoai',
      'sdt',
      'hotline',
      'phone number',
      'telephone',
      'contact number',
    ],
    titles: [
      'so dien thoai',
      'dien thoai',
      'hotline',
      'phone number',
      'telephone',
      'contact number',
    ],
  },
  {
    terms: [
      'lien he',
      'email',
      'website',
      'trang web',
      'contact',
      'email address',
    ],
    titles: ['lien he', 'email', 'website', 'trang web', 'contact'],
  },
  {
    terms: [
      'tien ich',
      'co gi',
      'dich vu',
      'amenities',
      'facilities',
      'services',
    ],
    titles: [
      'tien ich',
      'dich vu',
      'amenities',
      'facilities',
      'services',
      'suc chua',
      'doi tuong phu hop',
      'tiep can',
    ],
  },
  {
    terms: ['lich su', 'history', 'historical significance'],
    titles: ['lich su', 'history', 'historical significance'],
  },
  {
    terms: ['mo ta', 'gioi thieu', 'description', 'about'],
    titles: ['gioi thieu', 'mo ta', 'description', 'introduction', 'overview'],
  },
];

const CATEGORY_INTENTS: { terms: string[]; group: MapPlace['group'] }[] = [
  {
    terms: ['le hoi', 'su kien', 'festival', 'event'],
    group: 'events',
  },
  {
    terms: [
      'diem den',
      'di tich',
      'di san',
      'danh lam',
      'destination',
      'heritage',
      'attraction',
    ],
    group: 'destinations',
  },
  {
    terms: ['tour', 'luu tru', 'khach san', 'hotel', 'accommodation'],
    group: 'services',
  },
];

const DETAIL_LABELS: Record<string, { vi: string; en: string }> = {
  'gia ve': { vi: 'giá vé', en: 'admission price' },
  'gio hoat dong': { vi: 'giờ hoạt động', en: 'opening hours' },
  'thoi gian tham quan': {
    vi: 'thời gian tham quan',
    en: 'visit duration',
  },
  'thoi diem': { vi: 'thời điểm tham quan', en: 'best time to visit' },
  'so dien thoai': { vi: 'số điện thoại', en: 'phone number' },
  'lien he': { vi: 'thông tin liên hệ', en: 'contact information' },
  'tien ich': { vi: 'tiện ích', en: 'amenities' },
  'lich su': { vi: 'lịch sử', en: 'history' },
  'gioi thieu': { vi: 'giới thiệu', en: 'introduction' },
};

@Injectable()
export class TourismAssistantService {
  private readonly cachedPlaces = new Map<
    SiteLanguage,
    { expiresAt: number; places: MapPlace[] }
  >();
  private readonly pendingCatalog = new Map<SiteLanguage, Promise<MapPlace[]>>();

  constructor(private readonly mapCatalogService: MapCatalogService) {}

  async answer(
    question: string,
    length: AssistantLength = 'standard',
    language: SiteLanguage = 'vi',
  ): Promise<TourismAssistantReply> {
    const normalizedQuestion = this.normalize(question);
    const tokens = normalizedQuestion
      .split(' ')
      .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
    const places = await this.getPlaces(language);
    const recommendations =
      /goi y|di dau|di nhung dau|nhung dau|diem den|diem tham quan|nen tham quan|tham quan gi|lich trinh|du lich o dau|di du lich|recommend|where to go|where.*travel|what to see|places to visit|itinerary/u.test(
        normalizedQuestion,
      );
    const detailedQuestion =
      /chi tiet|thong tin day du|detailed information|full details|in detail/u.test(
        normalizedQuestion,
      );
    const responseLength = detailedQuestion ? 'detailed' : length;
    const category = CATEGORY_INTENTS.find(({ terms }) =>
      terms.some((term) => normalizedQuestion.includes(term)),
    );
    const locationTokens = [
      ...new Set(
        tokens.filter((token) =>
          places.some((place) =>
            this.normalize(this.placeLocation(place))
              .split(' ')
              .includes(token),
          ),
        ),
      ),
    ];
    const localityBrowse = recommendations && locationTokens.length >= 2;
    const matches = places
      .map((place) => ({
        place,
        score:
          this.score(place, normalizedQuestion, tokens) +
          (category?.group === place.group ? 4 : 0),
      }))
      .filter(
        ({ place, score }) =>
          (score >= 3 && tokens.length > 0) ||
          category?.group === place.group ||
          (recommendations && place.group === 'destinations'),
      )
      .sort((left, right) => right.score - left.score);
    const relevantMatches = localityBrowse
      ? matches.filter(({ place }) => {
          const placeLocationTokens = new Set(
            this.normalize(this.placeLocation(place)).split(' '),
          );
          return locationTokens.every((token) =>
            placeLocationTokens.has(token),
          );
        })
      : matches;

    if (!relevantMatches.length) {
      return {
        answer:
          language === 'en'
            ? 'I could not find matching information in the available tourism database. Try asking about a destination, heritage site, festival, or locality.'
            : 'Mình chưa tìm thấy thông tin phù hợp trong CSDL du lịch hiện có. Bạn thử hỏi tên địa điểm, di tích, lễ hội hoặc địa phương cụ thể nhé.',
        sources: [],
      };
    }

    const resultLimit =
      responseLength === 'short' ? 1 : responseLength === 'detailed' ? 3 : 2;
    const exactNameMatches = relevantMatches.filter(({ place }) => {
      const name = this.normalize(place.name);
      return name && normalizedQuestion.includes(name);
    });
    const selected = localityBrowse
      ? relevantMatches
      : (exactNameMatches.length ? exactNameMatches : relevantMatches).slice(
          0,
          resultLimit,
        );
    const addressQuestion =
      /dia chi|o dau|vi tri|duong di|address|where is|location|directions/u.test(
        normalizedQuestion,
      );
    const intent = DETAIL_INTENTS.find(({ terms }) =>
      terms.some((term) => normalizedQuestion.includes(term)),
    );
    const focusedResults = localityBrowse
      ? selected
      : addressQuestion || intent || detailedQuestion
        ? selected.slice(0, 1)
        : selected;
    const paragraphs = focusedResults.map(({ place }, index) =>
      localityBrowse
        ? `${index + 1}. ${place.name}`
        : this.formatPlace(
            place,
            index,
            addressQuestion,
            intent?.titles ?? [],
            responseLength,
            language,
          ),
    );
    const answerBody = paragraphs.join(localityBrowse ? '\n' : '\n\n');

    return {
      answer:
        language === 'en'
          ? localityBrowse
            ? `Places to visit in the requested area:\n\n${answerBody}`
            : `Based on your tourism database, I found:\n\n${answerBody}`
          : localityBrowse
            ? `Các địa điểm trong khu vực bạn hỏi:\n\n${answerBody}`
            : `Dựa trên CSDL du lịch của bạn, mình tìm thấy:\n\n${answerBody}`,
      sources: focusedResults.map(({ place }) => ({
        id: place.id,
        name: place.name,
        type: place.type,
        address: place.address,
        url: `/chi-tiet/${encodeURIComponent(place.id)}`,
      })),
    };
  }

  private async getPlaces(language: SiteLanguage): Promise<MapPlace[]> {
    const cached = this.cachedPlaces.get(language);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.places;
    }
    const pending = this.pendingCatalog.get(language);
    if (pending) return pending;

    const request = this.mapCatalogService
      .getCatalog(language)
      .then(({ places }) => {
        this.cachedPlaces.set(language, {
          expiresAt: Date.now() + CACHE_DURATION_MS,
          places,
        });
        return places;
      })
      .finally(() => {
        this.pendingCatalog.delete(language);
      });
    this.pendingCatalog.set(language, request);
    return request;
  }

  private score(
    place: MapPlace,
    question: string,
    tokens: string[],
  ): number {
    const name = this.normalize(place.name);
    const address = this.normalize(this.placeLocation(place));
    const searchable = this.normalize(
      [
        place.type,
        place.description,
        place.bestTime,
        place.seasonDescription,
        place.photoSpots,
        place.seasonalActivities,
        place.weatherNotes,
        place.status,
        ...(place.details ?? []).flatMap((detail) => [
          detail.label,
          detail.value,
        ]),
        ...(place.contentSections ?? []).flatMap((section) => [
          section.title,
          section.value,
        ]),
      ]
        .filter(Boolean)
        .join(' '),
    );

    let score = 0;
    for (const token of tokens) {
      if (name.includes(token)) score += 6;
      else if (address.includes(token)) score += 3;
      else if (searchable.includes(token)) score += 1;
    }
    if (name && question.includes(name)) score += 12;
    return score;
  }

  private placeLocation(place: MapPlace): string {
    const detailLocations = (place.details ?? [])
      .filter(({ label }) =>
        /dia diem|dia chi|location|address|locality/u.test(
          this.normalize(label),
        ),
      )
      .map(({ value }) => value);
    const sectionLocations = (place.contentSections ?? [])
      .filter(({ key, title }) =>
        /dia diem|xa phuong|huyen|tinh|location|address/u.test(
          this.normalize(`${key} ${title}`),
        ),
      )
      .map(({ value }) => value);
    return [place.address, ...detailLocations, ...sectionLocations]
      .filter(Boolean)
      .join(' ');
  }

  private formatPlace(
    place: MapPlace,
    index: number,
    addressQuestion: boolean,
    intentTitles: string[],
    length: AssistantLength,
    language: SiteLanguage,
  ): string {
    const lines = [
      `${index + 1}. ${place.name}${place.type ? ` — ${place.type}` : ''}`,
    ];
    if (addressQuestion) {
      lines.push(
        language === 'en'
          ? `Address: ${place.address ?? 'No address is available in the database.'}`
          : `Địa chỉ: ${place.address ?? 'CSDL chưa có địa chỉ cho địa điểm này.'}`,
      );
      if (place.lat !== null && place.lng !== null) {
        lines.push(
          language === 'en'
            ? `Coordinates: ${place.lat}, ${place.lng}`
            : `Tọa độ: ${place.lat}, ${place.lng}`,
        );
      }
      return lines.join('\n');
    }

    const facts = this.placeFacts(place, language);
    if (intentTitles.length) {
      const matchingDetails = facts.filter(({ key, title }) =>
        intentTitles.some(
          (term) =>
            this.normalize(title).includes(term) ||
            this.normalize(key).includes(term),
        ),
      );
      if (matchingDetails.length) {
        matchingDetails.forEach(({ title, value }) => {
          lines.push(`${title}: ${value}`);
        });
      } else {
        const primaryIntent = intentTitles[0];
        const requestedDetail =
          DETAIL_LABELS[primaryIntent]?.[
            language === 'en' ? 'en' : 'vi'
          ] ?? primaryIntent;
        lines.push(
          language === 'en'
            ? `The database does not contain ${requestedDetail} information for this place.`
            : `CSDL hiện chưa có thông tin "${requestedDetail}" cho địa điểm này.`,
        );
      }
      return lines.join('\n');
    }

    if (length === 'detailed') {
      const seen = new Set<string>();
      for (const { title, value } of facts) {
        const normalizedValue = this.normalize(value);
        if (!normalizedValue || seen.has(normalizedValue)) continue;
        seen.add(normalizedValue);
        lines.push(`${title}: ${value}`);
      }
      if (facts.length === 0) {
        lines.push(
          language === 'en'
            ? 'The database has no additional details for this place.'
            : 'CSDL hiện chưa có thêm thông tin chi tiết cho địa điểm này.',
        );
      }
    } else {
      if (place.description) {
        const descriptionLimit = length === 'short' ? 180 : 360;
        lines.push(this.limitText(place.description, descriptionLimit));
      }
      if (place.address) {
        lines.push(
          language === 'en'
            ? `Location: ${place.address}`
            : `Địa điểm: ${place.address}`,
        );
      }
      if (!place.description && !place.address) {
        lines.push(
          language === 'en'
            ? 'No description or address is available in the database.'
            : 'CSDL hiện chưa có mô tả hoặc địa chỉ cho địa điểm này.',
        );
      }
    }
    return lines.join('\n');
  }

  private placeFacts(
    place: MapPlace,
    language: SiteLanguage,
  ): { key: string; title: string; value: string }[] {
    const facts = [
      ...(place.contentSections ?? []).map(({ key, title, value }) => ({
        key,
        title,
        value,
      })),
      ...(place.details ?? []).map(({ label, value }) => ({
        key: label,
        title: label,
        value,
      })),
      {
        key: 'bestTime',
        title: language === 'en' ? 'Best time to visit' : 'Thời điểm tham quan đẹp nhất',
        value: place.bestTime ?? '',
      },
      {
        key: 'seasonDescription',
        title: language === 'en' ? 'Season description' : 'Mô tả mùa',
        value: place.seasonDescription ?? '',
      },
      {
        key: 'seasonalActivities',
        title: language === 'en' ? 'Seasonal activities' : 'Hoạt động theo mùa',
        value: place.seasonalActivities ?? '',
      },
      {
        key: 'weatherNotes',
        title: language === 'en' ? 'Weather notes' : 'Lưu ý thời tiết',
        value: place.weatherNotes ?? '',
      },
      {
        key: 'photoSpots',
        title: language === 'en' ? 'Photo spots' : 'Điểm chụp ảnh',
        value: place.photoSpots ?? '',
      },
    ];
    if (place.description) {
      facts.unshift({
        key: 'description',
        title: language === 'en' ? 'Introduction' : 'Giới thiệu',
        value: place.description,
      });
    }
    if (place.address) {
      facts.push({
        key: 'address',
        title: language === 'en' ? 'Address' : 'Địa chỉ',
        value: place.address,
      });
    }
    return facts.filter(({ value }) => value.trim());
  }

  private limitText(value: string, limit: number): string {
    const text = value.trim();
    if (text.length <= limit) return text;
    const excerpt = text.slice(0, limit);
    const lastSpace = excerpt.lastIndexOf(' ');
    return `${excerpt.slice(0, lastSpace > limit * 0.7 ? lastSpace : limit).trimEnd()}…`;
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/đ/giu, 'd')
      .toLocaleLowerCase('vi')
      .replace(/[^a-z0-9]+/gu, ' ')
      .trim()
      .replace(/\s+/gu, ' ');
  }
}
