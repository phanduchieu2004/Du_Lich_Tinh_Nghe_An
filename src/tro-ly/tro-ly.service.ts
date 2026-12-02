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
    ],
    titles: ['gia ve', 'phi', 'admission', 'ticket price', 'entrance fee'],
  },
  {
    terms: [
      'gio mo cua',
      'thoi gian mo cua',
      'gio hoat dong',
      'opening hours',
      'open hours',
    ],
    titles: [
      'gio hoat dong',
      'gio mo cua',
      'thoi gian mo cua',
      'opening hours',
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
    titles: ['thoi diem', 'mua', 'best time to visit'],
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
      /goi y|di dau|diem den|tham quan|lich trinh|recommend|where to go|itinerary/u.test(
        normalizedQuestion,
      );
    const category = CATEGORY_INTENTS.find(({ terms }) =>
      terms.some((term) => normalizedQuestion.includes(term)),
    );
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

    if (!matches.length) {
      return {
        answer:
          language === 'en'
            ? 'I could not find matching information in the available tourism database. Try asking about a destination, heritage site, festival, or locality.'
            : 'Mình chưa tìm thấy thông tin phù hợp trong CSDL du lịch hiện có. Bạn thử hỏi tên địa điểm, di tích, lễ hội hoặc địa phương cụ thể nhé.',
        sources: [],
      };
    }

    const resultLimit =
      length === 'short' ? 1 : length === 'detailed' ? 3 : 2;
    const descriptionLimit =
      length === 'short' ? 180 : length === 'detailed' ? 650 : 360;
    const selected = matches.slice(0, resultLimit);
    const addressQuestion =
      /dia chi|o dau|vi tri|duong di|address|where is|location|directions/u.test(
        normalizedQuestion,
      );
    const intent = DETAIL_INTENTS.find(({ terms }) =>
      terms.some((term) => normalizedQuestion.includes(term)),
    );
    const focusedResults =
      addressQuestion || intent ? selected.slice(0, 1) : selected;
    const paragraphs = focusedResults.map(({ place }, index) =>
      this.formatPlace(
        place,
        index,
        descriptionLimit,
        addressQuestion,
        intent?.titles ?? [],
        language,
      ),
    );

    return {
      answer:
        language === 'en'
          ? `Based on your tourism database, I found:\n\n${paragraphs.join('\n\n')}`
          : `Dựa trên CSDL du lịch của bạn, mình tìm thấy:\n\n${paragraphs.join('\n\n')}`,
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
    const address = this.normalize(place.address ?? '');
    const searchable = this.normalize(
      [
        place.type,
        place.description,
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

  private formatPlace(
    place: MapPlace,
    index: number,
    descriptionLimit: number,
    addressQuestion: boolean,
    intentTitles: string[],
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
    }

    const matchingDetails = [
      ...(place.contentSections ?? []).map(({ title, value }) => ({
        title,
        value,
      })),
      ...(place.details ?? []).map(({ label, value }) => ({
        title: label,
        value,
      })),
    ].filter(({ title }) =>
      intentTitles.some((term) => this.normalize(title).includes(term)),
    );
    if (matchingDetails.length) {
      matchingDetails.slice(0, 2).forEach(({ title, value }) => {
        lines.push(`${title}: ${this.limitText(value, descriptionLimit)}`);
      });
    } else if (place.description) {
      lines.push(this.limitText(place.description, descriptionLimit));
    }
    if (!addressQuestion && place.address) {
      lines.push(
        language === 'en'
          ? `Location: ${place.address}`
          : `Địa điểm: ${place.address}`,
      );
    }
    if (!matchingDetails.length && !place.description && !place.address) {
      lines.push(
        language === 'en'
          ? 'No description or address is available in the database.'
          : 'CSDL hiện chưa có mô tả hoặc địa chỉ cho địa điểm này.',
      );
    }
    return lines.join('\n');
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
