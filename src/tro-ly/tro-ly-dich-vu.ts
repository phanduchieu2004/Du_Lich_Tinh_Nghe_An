import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { MapPlace } from '../ban-do/ban-do-dich-vu.js';
import { MapCatalogService } from '../ban-do/ban-do-danh-muc-dich-vu.js';
import type { SiteLanguage } from '../ngon-ngu/ngon-ngu-dich-vu.js';

export type AssistantLength = 'short' | 'standard' | 'detailed';
export type RouteSuggestionTheme =
  | 'all'
  | 'scenic'
  | 'heritage'
  | 'nature'
  | 'balanced';
export type RouteTransportProfile = 'driving' | 'walking';

export interface RouteSuggestionInput {
  selectedPlaceIds: string[];
  excludePlaceIds?: string[];
  userLocation?: { lat: number; lng: number } | null;
  profile?: RouteTransportProfile;
  theme?: RouteSuggestionTheme;
  maxRadiusKm?: number | null;
  note?: string;
  limit?: number;
  language?: SiteLanguage;
}

export interface RouteSuggestionItem {
  id: string;
  source: MapPlace['source'];
  name: string;
  type: string | null;
  address: string | null;
  imageUrl: string | null;
  lat: number;
  lng: number;
  url: string;
  distanceKm: number;
  nearestStopId: string | null;
  nearestStopName: string | null;
  onRouteCorridor: boolean;
  reason: string;
  highlight: string | null;
}

export interface RouteOptimizationResult {
  orderedPlaceIds: string[];
  currentDistanceKm: number;
  optimizedDistanceKm: number;
  savedDistanceKm: number;
  estimatedMinutes: number;
  isAlreadyOptimal: boolean;
}

export interface RouteSuggestionReply {
  summary: string;
  provider: 'gemini' | 'database';
  anchorMode: 'selected' | 'user-location' | 'featured';
  warning?: string;
  expandedRadius: boolean;
  effectiveRadiusKm: number | null;
  suggestions: RouteSuggestionItem[];
  routeOptimization: RouteOptimizationResult | null;
}

export interface TourismAssistantSource {
  id: string;
  name: string;
  type: string | null;
  address: string | null;
  url: string;
  media?: TourismAssistantMedia[];
}

export interface TourismAssistantMedia {
  type: 'image' | 'video' | 'audio';
  title: string | null;
  url: string;
  thumbnail?: string | null;
}

export interface TourismAssistantReply {
  answer: string;
  sources: TourismAssistantSource[];
  provider?: 'gemini' | 'database';
  warning?: string;
  itineraryPlans?: TourismAssistantItineraryPlan[];
  itineraryDraftStatus?: 'collecting' | 'completed';
}

export interface TourismAssistantItineraryPlan {
  title: string;
  summary: string;
  body: string;
  placeIds: string[];
  sources: TourismAssistantSource[];
}

export interface TourismAssistantItineraryDraft {
  status: 'collecting' | 'completed';
  rawQuestion: string;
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
    terms: [
      'tour',
      'luu tru',
      'khach san',
      'nha nghi',
      'homestay',
      'resort',
      'hotel',
      'accommodation',
    ],
    group: 'services',
  },
  {
    terms: ['van hoa', 'lang nghe', 'nghe thuat', 'am thuc', 'dac san', 'culture'],
    group: 'culture',
  },
];

const SEMANTIC_CONCEPTS: { triggers: string[]; expansions: string[] }[] = [
  {
    triggers: ['bien', 'tam bien', 'bai bien', 'bai tam', 'hai san', 'beach', 'sea'],
    expansions: ['bien', 'bai tam', 'cua lo', 'dao', 'bai lu', 'cua hoi', 'quynh'],
  },
  {
    triggers: ['chup anh', 'check in', 'song ao', 'canh dep', 'dep nhat', 'photo', 'scenic'],
    expansions: ['canh quan', 'thang canh', 'diem chup anh', 'sinh thai', 'ho', 'thac', 'bien'],
  },
  {
    triggers: ['sinh thai', 'thien nhien', 'rung', 'thac', 'nui', 'vuon quoc gia', 'nature', 'eco'],
    expansions: ['sinh thai', 'vuon quoc gia', 'pu mat', 'thac', 'rung', 'hang', 'suoi'],
  },
  {
    triggers: ['tam linh', 'di le', 'chua', 'den', 'thap', 'linh thieng', 'temple', 'pagoda'],
    expansions: ['den', 'chua', 'tam linh', 'di tich', 'lang mo', 'tho'],
  },
  {
    triggers: ['bac ho', 'ho chi minh', 'que bac', 'lang sen', 'kim lien'],
    expansions: ['kim lien', 'lang sen', 'ho chi minh', 'nam dan', 'chung son'],
  },
  {
    triggers: ['mua', 'thoi tiet', 'thang', 'xuan', 'he', 'thu', 'dong', 'season', 'weather'],
    expansions: ['mua', 'thoi diem', 'thoi tiet', 'hoat dong theo mua'],
  },
  {
    triggers: ['nghi ngoi', 'o dau', 'khach san', 'homestay', 'nha nghi', 'luu tru', 'stay', 'hotel'],
    expansions: ['luu tru', 'khach san', 'nha nghi', 'homestay', 'resort'],
  },
  {
    triggers: ['van hoa', 'lich su', 'di san', 'bao tang', 'lang nghe', 'history', 'museum'],
    expansions: ['di tich', 'lich su', 'van hoa', 'bao tang', 'lang nghe', 'di san'],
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

// Landmark reference points bundled from the project's own CSDL/VR360 data.
// Used only when an exact place record is not present in the catalog.
const NEARBY_LANDMARK_COORDINATES: {
  aliases: string[];
  lat: number;
  lng: number;
}[] = [
  {
    aliases: [
      'dai hoc vinh',
      'truong dai hoc vinh',
      'vinh university',
    ],
    lat: 18.6584,
    lng: 105.6953,
  },
];

@Injectable()
export class TourismAssistantService {
  private readonly logger = new Logger(TourismAssistantService.name);
  private readonly speechCache = new Map<string, Buffer>();
  private pool: Pool | undefined;
  private readonly cachedPlaces = new Map<
    SiteLanguage,
    { expiresAt: number; places: MapPlace[] }
  >();
  private readonly pendingCatalog = new Map<SiteLanguage, Promise<MapPlace[]>>();

  constructor(
    private readonly mapCatalogService: MapCatalogService,
    private readonly configService: ConfigService,
  ) {}

  async answer(
    question: string,
    length: AssistantLength = 'standard',
    language: SiteLanguage = 'vi',
    userId?: string,
  ): Promise<TourismAssistantReply> {
    const conversationContext = userId
      ? await this.getShortConversationContext(userId)
      : [];
    const resolvedQuestion =
      conversationContext.length
        ? this.resolveConversationQuestion(
            question,
            conversationContext,
          )
        : question;
    const normalizedQuestion = this.normalize(resolvedQuestion);
    const tokens = normalizedQuestion
      .split(' ')
      .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
    const places = await this.getPlaces(language);
    const greetingIntent =
      /^(xin chao|chao|chao ban|chao tro ly|hello|hi|hey|ban la ai|ban giup duoc gi|co the hoi gi|sabaidee|ສະບາຍດີ)([!?. ]|$)/u.test(
        normalizedQuestion,
      ) && tokens.length <= 6;
    if (greetingIntent) {
      const destinationCount = places.filter(
        (place) => place.group === 'destinations',
      ).length;
      const eventCount = places.filter(
        (place) => place.group === 'events',
      ).length;
      const serviceCount = places.filter(
        (place) => place.group === 'services',
      ).length;
      return {
        answer:
          language === 'en'
            ? `Hello! I am the Nghe An Tourism Virtual Assistant. I can help you look up information directly from our tourism database (${destinationCount} destinations, ${eventCount} festivals & events, and ${serviceCount} tours & services). Feel free to ask me about any attraction, ticket price, best season to visit, nearby scenic spots, or ask me to build an itinerary for your trip!`
            : language === 'lo'
              ? `ສະບາຍດີ! ຂ້ອຍແມ່ນຜູ້ຊ່ວຍການທ່ອງທ່ຽວແຂວງເງະອານ. ຂ້ອຍສາມາດຊ່ວຍທ່ານຄົ້ນຫາຂໍ້ມູນຈາກຖານຂໍ້ມູນການທ່ອງທ່ຽວ (${destinationCount} ຈຸດໝາຍ, ${eventCount} ງານບຸນ ແລະ ${serviceCount} ການບໍລິການ). ທ່ານສາມາດຖາມກ່ຽວກັບສະຖານທີ່, ຄ່າເຂົ້າຊົມ, ລະດູການທ່ອງທ່ຽວ ຫຼື ວາງແຜນການເດີນທາງໄດ້ເລີຍ!`
              : `Xin chào bạn! Mình là Trợ lý ảo Du lịch Nghệ An. Hiện tại, hệ thống đang lưu trữ dữ liệu về ${destinationCount} điểm đến, ${eventCount} lễ hội & sự kiện cùng ${serviceCount} tour và dịch vụ du lịch trên địa bàn tỉnh. Bạn có thể hỏi mình bất cứ điều gì như địa chỉ, giá vé, mùa tham quan đẹp, điểm chụp ảnh, lễ hội hay nhờ mình gợi ý lộ trình du lịch phù hợp nhé!`,
        sources: [],
        provider: 'database',
      };
    }

    const overviewIntent =
      /co bao nhieu|tong so|thong ke|co may|csdl co gi|du lieu co gi|co nhung gi o nghe an|how many places|what is in the database/u.test(
        normalizedQuestion,
      );
    if (overviewIntent) {
      const destinationPlaces = places.filter(
        (place) => place.group === 'destinations',
      );
      const eventPlaces = places.filter((place) => place.group === 'events');
      const servicePlaces = places.filter(
        (place) => place.group === 'services',
      );
      const culturePlaces = places.filter((place) => place.group === 'culture');
      const highlights = destinationPlaces.slice(0, 4);
      const highlightNames = highlights.map((place) => place.name).join(', ');
      return {
        answer:
          language === 'en'
            ? `According to the Nghe An tourism database, we currently have ${places.length} tourism records, including ${destinationPlaces.length} destinations, ${eventPlaces.length} festivals & events, ${servicePlaces.length} tours & accommodations, and ${culturePlaces.length} cultural entries.${highlightNames ? ` Some notable destinations are ${highlightNames}.` : ''} Which place or topic would you like me to tell you more about?`
            : language === 'lo'
              ? `ອີງຕາມຖານຂໍ້ມູນການທ່ອງທ່ຽວເງະອານ, ປັດຈຸບັນມີທັງໝົດ ${places.length} ລາຍການ ລວມມີ ${destinationPlaces.length} ຈຸດໝາຍ, ${eventPlaces.length} ງານບຸນ, ${servicePlaces.length} ການບໍລິການ ແລະ ${culturePlaces.length} ວັດທະນະທຳ.${highlightNames ? ` ສະຖານທີ່ໂດດເດັ່ນເຊັ່ນ: ${highlightNames}.` : ''}`
              : `Chào bạn, theo thống kê trực tiếp từ cơ sở dữ liệu Du lịch Nghệ An, hệ thống hiện có tổng cộng ${places.length} bản ghi du lịch, bao gồm ${destinationPlaces.length} điểm đến, ${eventPlaces.length} lễ hội & sự kiện, ${servicePlaces.length} tour & dịch vụ lưu trú và ${culturePlaces.length} mục văn hóa.${highlightNames ? ` Một số điểm đến tiêu biểu bạn có thể khám phá gồm ${highlightNames}.` : ''} Bạn muốn mình giới thiệu chi tiết hơn về địa điểm hay nhóm nội dung nào?`,
        sources: highlights.map((place) => ({
          id: place.id,
          name: place.name,
          type: place.type,
          address: place.address,
          url: this.buildPlaceDetailUrl(place),
        })),
        provider: 'database',
      };
    }

    const recommendations =
      /goi y|di dau|di nhung dau|nhung dau|o dau dep|o dau hay|diem den|diem tham quan|nen tham quan|tham quan gi|lich trinh|du lich o dau|di du lich|noi tieng|dep nhat|co gi hay|co gi dep|recommend|where to go|where.*travel|what to see|places to visit|itinerary/u.test(
        normalizedQuestion,
      );
    const detailedQuestion =
      /chi tiet|thong tin day du|detailed information|full details|in detail/u.test(
        normalizedQuestion,
      );
    const mediaQuestion =
      /anh|hinh|hinh anh|video|clip|phim|am thanh|audio|thu vien|media|picture|photo|image|gallery|show.*image|xem.*video/u.test(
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
    const nearIntent =
      /gan|near|xung quanh|quanh|lan can|closest|nearest/u.test(
        normalizedQuestion,
      );
    const nearbyBrowse =
      nearIntent &&
      (recommendations ||
        /du lich|diem den|tham quan|tour|visit|travel|di dau/u.test(
          normalizedQuestion,
        ));
    const itineraryIntent =
      /lap lich|tao lich|lo trinh|lich trinh|tour du lich|tao tour|chuyen di|dat tour|ngay|dem|trieu|ngan sach|itinerary|trip plan/u.test(
        normalizedQuestion,
      );
    const draft = userId
      ? await this.getItineraryDraft(userId)
      : null;
    const looksLikeDraftFollowUp =
      /\d|ngay|dem|trieu|ngan sach|nguoi|mot minh|gia dinh|cap doi|doan|diem|tour|lich trinh|lo trinh/u.test(
        this.normalize(question),
      );
    if (draft?.status === 'collecting' && looksLikeDraftFollowUp) {
      const combinedQuestion =
        `${draft.rawQuestion}\nThông tin người dùng bổ sung: ${resolvedQuestion}`;
      const combinedNormalized = this.normalize(combinedQuestion);
      const itineraries = [0, 1, 2]
        .map((variant) =>
          this.buildItinerary(
            combinedNormalized,
            combinedQuestion,
            places,
            language,
            variant,
          ),
        )
        .filter(
          (
            itinerary,
          ): itinerary is {
            body: string;
            sources: TourismAssistantSource[];
            placeIds: string[];
            title: string;
            summary: string;
          } => Boolean(itinerary),
        );
      const itinerary = itineraries[0];
      if (itinerary) {
        const collecting =
          /Bạn đi bao lâu|Ngân sách của bạn|Đoàn đi có bao nhiêu|Bạn muốn tham quan khoảng/u.test(
            itinerary.body,
          );
        if (collecting) {
          return {
            answer: itinerary.body,
            sources: [],
            provider: 'database',
            itineraryDraftStatus: 'collecting',
          };
        }
        return {
          answer:
            language === 'vi'
              ? `Mình đã lập 3 giải pháp lộ trình đề xuất từ CSDL dựa trên toàn bộ tin nhắn vừa rồi. Giải pháp 1: ${itinerary.title}\n\n${itinerary.body}\n\nBạn hãy xác nhận điểm xuất phát, ngày khởi hành, số người, mức lưu trú và ý định lưu hoặc đặt tour.`
              : itinerary.body,
          sources: itineraries
            .flatMap((plan) => plan.sources)
            .filter(
              (source, index, sources) =>
                sources.findIndex((item) => item.id === source.id) === index,
            ),
          provider: 'database',
          itineraryPlans: itineraries,
          itineraryDraftStatus: 'completed',
        };
      }
    }
    const shouldContinueDraft =
      (Boolean(draft?.status === 'collecting') && looksLikeDraftFollowUp) ||
      itineraryIntent;
    if (shouldContinueDraft) {
      const combinedQuestion =
        draft?.status === 'collecting'
          ? `${draft.rawQuestion}\nThông tin người dùng bổ sung: ${question}`
          : question;
      const combinedNormalized = this.normalize(combinedQuestion);
      const itineraries = [0, 1, 2]
        .map((variant) =>
          this.buildItinerary(
            combinedNormalized,
            combinedQuestion,
            places,
            language,
            variant,
          ),
        )
        .filter(
          (
            itinerary,
          ): itinerary is {
            body: string;
            sources: TourismAssistantSource[];
            placeIds: string[];
            title: string;
            summary: string;
          } => Boolean(itinerary),
        );
      if (itineraries.length) {
        const itinerary = itineraries[0];
        const collecting =
          itineraries.some((plan) =>
            /Cần bổ sung|Please specify|vui lòng cho biết|bạn vui lòng cho biết|bạn đi bao lâu|ngân sách của bạn|đoàn đi có bao nhiêu|how long will you travel|what is your budget|ກະລຸນາບອກ/u.test(
              plan.body.toLocaleLowerCase('vi'),
            ),
          );
        if (collecting) {
          return {
            answer:
              language === 'en'
                ? `${itinerary.body}\n\nPlease send the missing details in one reply.`
                : language === 'lo'
                  ? `${itinerary.body}\n\nກະລຸນາສົ່ງຂໍ້ມູນທີ່ຂາດໃນຄຳຕອບດຽວ.`
                  : itinerary.body,
            sources: [],
            provider: 'database',
            itineraryDraftStatus: 'collecting',
          };
        }
        const itineraryAnswer =
          language === 'en'
            ? `Hello! Based on your travel request and the Nghe An tourism database, I have prepared 3 itinerary options for you. Option 1 is "${itineraries[0].title}":\n\n${itinerary.body}\n\nPlease confirm your exact departure location, travel dates, number of people, accommodation level, and whether you want to save or reserve this itinerary.`
            : language === 'lo'
              ? `ສະບາຍດີ! ອີງຕາມຄຳຂໍຂອງທ່ານ, ຂ້ອຍໄດ້ຈັດທຳ 3 ຕົວເລືອກໂຄງການທ່ອງທ່ຽວຈາກຖານຂໍ້ມູນ. ຕົວເລືອກທີ 1: ${itineraries[0].title}\n\n${itinerary.body}\n\nກະລຸນາຢືນຢັນຈຸດອອກເດີນທາງ, ວັນທີ, ຈຳນວນຄົນ, ລະດັບທີ່ພັກ ແລະ ວ່າຈະບັນທຶກ ຫຼື ຈອງໂຄງການນີ້ບໍ່.`
              : `Chào bạn, dựa trên nhu cầu chuyến đi của bạn, mình đã tổng hợp 3 giải pháp lộ trình đề xuất từ CSDL du lịch Nghệ An để bạn dễ dàng lựa chọn. Với giải pháp 1 (${itineraries[0].title}), lịch trình chi tiết được sắp xếp như sau:\n\n${itinerary.body}\n\nĐể mình hoàn thiện kế hoạch sát nhất với nhu cầu, bạn hãy xác nhận điểm xuất phát, ngày khởi hành, số người, mức lưu trú và ý định lưu hoặc đặt tour nhé!`;
        return {
          answer: itineraryAnswer,
          sources: itineraries.flatMap((plan) => plan.sources)
            .filter(
              (source, index, sources) =>
                sources.findIndex((item) => item.id === source.id) === index,
            ),
          provider: 'database',
          itineraryPlans: itineraries,
          itineraryDraftStatus: collecting ? 'collecting' : 'completed',
        };
      }
    }
    const matchedConcepts = SEMANTIC_CONCEPTS.filter(({ triggers }) =>
      triggers.some((trigger) => normalizedQuestion.includes(trigger)),
    );
    const conceptExpansions = [
      ...new Set(matchedConcepts.flatMap(({ expansions }) => expansions)),
    ];
    const matches = places
      .map((place) => ({
        place,
        score:
          this.score(place, normalizedQuestion, tokens, conceptExpansions) +
          (category?.group === place.group ? 4 : 0),
      }))
      .filter(
        ({ place, score }) =>
          (score >= 2 && (tokens.length > 0 || conceptExpansions.length > 0)) ||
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

    let nearbyAnchor: MapPlace | undefined;
    let nearbyAnchorCoordinates:
      | { lat: number; lng: number }
      | undefined;
    let nearbyMatches: { place: MapPlace; score: number }[] = [];
    if (nearbyBrowse) {
      const landmark = NEARBY_LANDMARK_COORDINATES.find(({ aliases }) =>
        aliases.some((alias) => normalizedQuestion.includes(alias)),
      );
      if (landmark) {
        nearbyAnchorCoordinates = { lat: landmark.lat, lng: landmark.lng };
      } else {
        nearbyAnchor = places
          .map((place) => {
            const name = this.normalize(place.name);
            const location = this.normalize(this.placeLocation(place));
            let score = 0;
            if (name && normalizedQuestion.includes(name)) score += 20;
            for (const token of tokens) {
              if (name.includes(token)) score += 5;
              else if (location.includes(token)) score += 2;
            }
            return { place, score };
          })
          .filter(({ score }) => score > 0)
          .sort((left, right) => right.score - left.score)[0]?.place;
      }
      if (
        !nearbyAnchorCoordinates &&
        nearbyAnchor &&
        nearbyAnchor.lat !== null &&
        nearbyAnchor.lng !== null
      ) {
        nearbyAnchorCoordinates = {
          lat: nearbyAnchor.lat,
          lng: nearbyAnchor.lng,
        };
      }

      if (nearbyAnchor || nearbyAnchorCoordinates) {
        nearbyMatches = places
          .filter(
            (place) =>
              place.id !== nearbyAnchor?.id &&
              place.group === 'destinations',
          )
          .map((place) => {
            let distance = Number.POSITIVE_INFINITY;
            if (
              nearbyAnchorCoordinates &&
              place.lat !== null &&
              place.lng !== null
            ) {
              distance = this.distanceKm(
                nearbyAnchorCoordinates.lat,
                nearbyAnchorCoordinates.lng,
                place.lat,
                place.lng,
              );
            } else {
              if (!nearbyAnchor) {
                distance = 100_000;
                return {
                  place,
                  distance,
                  score: this.score(
                    place,
                    normalizedQuestion,
                    tokens,
                  ),
                };
              }
              const anchorLocation = this.normalize(
                this.placeLocation(nearbyAnchor!),
              );
              const placeLocation = this.normalize(this.placeLocation(place));
              const sharedLocationTokens = anchorLocation
                .split(' ')
                .filter(
                  (token) =>
                    token.length > 2 &&
                    placeLocation.split(' ').includes(token),
                ).length;
              distance = 100_000 - sharedLocationTokens * 10;
            }
            return {
              place,
              distance,
              score: this.score(place, normalizedQuestion, tokens),
            };
          })
          .sort(
            (left, right) =>
              left.distance - right.distance || right.score - left.score,
          )
          .slice(0, 5)
          .map(({ place, score }) => ({ place, score }));
      }
    }

    if (nearbyBrowse && nearbyMatches.length) {
      relevantMatches.splice(
        0,
        relevantMatches.length,
        ...nearbyMatches,
      );
    }

    if (nearbyBrowse && !nearbyMatches.length) {
      return {
        answer:
          language === 'en'
            ? 'I could not identify the requested location in the tourism database. Please provide a nearby place name or the exact area you mean.'
            : language === 'lo'
              ? 'ຂ້ອຍບໍ່ສາມາດຢືນຢັນສະຖານທີ່ທີ່ທ່ານຖາມຈາກຖານຂໍ້ມູນໄດ້. ກະລຸນາບອກຊື່ສະຖານທີ່ຫຼືພື້ນທີ່ທີ່ຊັດເຈນກ່ວາ.'
              : 'Mình chưa xác định được vị trí gần đó trong CSDL. Bạn vui lòng cho biết tên địa điểm lân cận hoặc khu vực cụ thể hơn nhé.',
        sources: [],
        provider: 'database',
      };
    }

    if (!relevantMatches.length) {
      return {
        answer:
          language === 'en'
            ? 'Sorry, I could not find matching information in the Nghe An tourism database for your question yet. You can ask me about a specific destination, historical site, festival, best travel season, or locality in Nghe An.'
            : language === 'lo'
              ? 'ຂໍອະໄພ, ຂ້ອຍຍັງບໍ່ພົບຂໍ້ມູນທີ່ກົງກັບຄຳຖາມຂອງທ່ານໃນຖານຂໍ້ມູນການທ່ອງທ່ຽວເງະອານ. ທ່ານສາມາດລອງຖາມຊື່ສະຖານທີ່, ແຫຼ່ງມໍລະດົກ, ງານບຸນ ຫຼື ພື້ນທີ່ໃນແຂວງເງະອານໄດ້.'
              : 'Xin lỗi bạn, mình hiện chưa tìm thấy thông tin phù hợp trong CSDL du lịch Nghệ An cho nội dung bạn vừa hỏi. Bạn có thể hỏi rõ hơn về tên điểm đến, di tích, lễ hội, mùa tham quan đẹp hoặc địa phương cụ thể tại Nghệ An để mình tra cứu chính xác giúp bạn nhé!',
        sources: [],
      };
    }

    const resultLimit =
      responseLength === 'short' ? 1 : responseLength === 'detailed' ? 3 : 2;
    const exactNameMatches = relevantMatches.filter(({ place }) => {
      const name = this.normalize(place.name);
      return name && normalizedQuestion.includes(name);
    });
    const selected = localityBrowse || nearbyBrowse
      ? relevantMatches
      : (exactNameMatches.length ? exactNameMatches : relevantMatches).slice(
          0,
          resultLimit,
        );
    const addressQuestion =
      /dia chi|vi tri|duong di|address|where is|location|directions/u.test(
        normalizedQuestion,
      ) ||
      (!recommendations && /\bo dau\b/u.test(normalizedQuestion));
    const intent = DETAIL_INTENTS.find(({ terms }) =>
      terms.some((term) => normalizedQuestion.includes(term)),
    );
    const focusedResults = localityBrowse || nearbyBrowse
      ? selected
      : addressQuestion || intent || detailedQuestion
        ? selected.slice(0, 1)
        : selected;
    const paragraphs = focusedResults.map(({ place }, index) =>
      localityBrowse || nearbyBrowse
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

    const nearbyPrompt =
      language === 'en'
        ? 'Which of these places would you like to view in detail?'
        : language === 'lo'
          ? 'ທ່ານຕ້ອງການເບິ່ງລາຍລະອຽດສະຖານທີ່ໃດ?'
          : 'Bạn muốn xem chi tiết địa điểm nào?';
    const databaseAnswer = this.buildConversationalDatabaseAnswer({
      language,
      nearbyBrowse,
      localityBrowse,
      addressQuestion,
      intent,
      recommendations,
      answerBody,
      nearbyPrompt,
      focusedCount: focusedResults.length,
      primaryPlaceName: focusedResults[0]?.place.name ?? null,
    });

    const geminiAnswer = await this.generateGeminiAnswer({
      question,
      length: responseLength,
      language,
      databaseAnswer,
      places: focusedResults.map(({ place }) => place),
      allPlaces: relevantMatches.map(({ place }) => place),
      nearbyPrompt: nearbyBrowse ? nearbyPrompt : undefined,
    });

    return {
      answer: geminiAnswer.answer,
      sources: focusedResults.map(({ place }) => ({
        id: place.id,
        name: place.name,
        type: place.type,
        address: place.address,
        url: `/chi-tiet/${encodeURIComponent(place.id)}`,
        media: mediaQuestion
          ? this.getPlaceMedia(place)
          : [],
      })),
      provider: geminiAnswer.provider,
      warning: geminiAnswer.warning,
    };
  }

  async suggestRouteDestinations(
    input: RouteSuggestionInput,
  ): Promise<RouteSuggestionReply> {
    const language: SiteLanguage = input.language ?? 'vi';
    const profile: RouteTransportProfile =
      input.profile === 'walking' ? 'walking' : 'driving';
    const theme: RouteSuggestionTheme =
      input.theme === 'all' ||
      input.theme === 'heritage' ||
      input.theme === 'nature' ||
      input.theme === 'balanced'
        ? input.theme
        : 'scenic';
    const limit = Math.min(Math.max(Math.round(input.limit ?? 5), 1), 8);
    const maxRadiusKm =
      typeof input.maxRadiusKm === 'number' &&
      Number.isFinite(input.maxRadiusKm) &&
      input.maxRadiusKm > 0
        ? Math.min(input.maxRadiusKm, 300)
        : null;
    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 200) : '';
    const normalizedNote = note ? this.normalize(note) : '';
    const noteTokens = normalizedNote
      ? normalizedNote
          .split(' ')
          .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
      : [];

    const places = await this.getPlaces(language);
    const placesById = new Map(places.map((place) => [place.id, place]));
    const selectedIds = [
      ...new Set(
        (input.selectedPlaceIds ?? []).filter(
          (id): id is string => typeof id === 'string' && id.trim().length > 0,
        ),
      ),
    ].slice(0, 10);
    const selectedStops = selectedIds
      .map((id) => placesById.get(id))
      .filter(
        (place): place is MapPlace & { lat: number; lng: number } =>
          Boolean(
            place &&
              place.lat !== null &&
              place.lng !== null &&
              Number.isFinite(place.lat) &&
              Number.isFinite(place.lng),
          ),
      );
    const selectedIdSet = new Set(selectedIds);
    const excludeIdSet = new Set(
      (input.excludePlaceIds ?? []).filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0,
      ),
    );

    const routeOptimization =
      selectedStops.length >= 2
        ? this.optimizeRouteOrder(selectedStops, profile)
        : null;

    const eligibleBase = places.filter(
      (place): place is MapPlace & { lat: number; lng: number } =>
        place.lat !== null &&
        place.lng !== null &&
        Number.isFinite(place.lat) &&
        Number.isFinite(place.lng) &&
        place.status !== 'Ngừng hoạt động' &&
        !selectedIdSet.has(place.id) &&
        (theme === 'all' ||
          place.group === 'destinations' ||
          (theme === 'heritage' && place.group === 'culture')),
    );
    const unvisitedEligible = eligibleBase.filter(
      (place) => !excludeIdSet.has(place.id),
    );
    const candidatePool = unvisitedEligible.length
      ? unvisitedEligible
      : eligibleBase;

    const userLocation =
      input.userLocation &&
      typeof input.userLocation.lat === 'number' &&
      typeof input.userLocation.lng === 'number' &&
      Number.isFinite(input.userLocation.lat) &&
      Number.isFinite(input.userLocation.lng) &&
      input.userLocation.lat >= -90 &&
      input.userLocation.lat <= 90 &&
      input.userLocation.lng >= -180 &&
      input.userLocation.lng <= 180
        ? { lat: input.userLocation.lat, lng: input.userLocation.lng }
        : null;
    const anchorMode: 'selected' | 'user-location' | 'featured' =
      selectedStops.length > 0
        ? 'selected'
        : userLocation
          ? 'user-location'
          : 'featured';

    if (!candidatePool.length) {
      return {
        summary:
          language === 'en'
            ? 'No additional nearby destinations with coordinates were found in the database.'
            : language === 'lo'
              ? 'ບໍ່ພົບສະຖານທີ່ທ່ອງທ່ຽວໃກ້ຄຽງເພີ່ມເຕີມທີ່ມີພິກັດໃນຖານຂໍ້ມູນ.'
              : 'Hiện chưa tìm thấy thêm điểm du lịch có tọa độ phù hợp trong CSDL để gợi ý.',
        provider: 'database',
        anchorMode,
        expandedRadius: false,
        effectiveRadiusKm: maxRadiusKm,
        suggestions: [],
        routeOptimization,
      };
    }

    type ScoredCandidate = {
      place: MapPlace & { lat: number; lng: number };
      distanceKm: number;
      nearestStopId: string | null;
      nearestStopName: string | null;
      onRouteCorridor: boolean;
      scenicScore: number;
      totalScore: number;
      highlight: string | null;
    };

    const scoreScenicPlace = (
      place: MapPlace & { lat: number; lng: number },
    ): number => {
      const searchable = this.normalize(
        [
          place.name,
          place.type,
          place.description,
          place.photoSpots,
          place.bestTime,
          place.seasonDescription,
          place.seasonalActivities,
        ]
          .filter(Boolean)
          .join(' '),
      );
      let score = 0;
      if (place.imageUrl || (place.images && place.images.length > 0)) {
        score += 2.5;
      }
      if (place.photoSpots && place.photoSpots.trim().length > 0) {
        score += 3;
      }
      if (place.bestTime && place.bestTime.trim().length > 0) {
        score += 1.5;
      }
      if (place.description && place.description.trim().length >= 40) {
        score += 1.5;
      }
      if (
        /canh quan|sinh thai|danh lam|thang canh|bai bien|bien|thac|vuon quoc gia|di tich|den|chua|bao tang|lang sen|ho|nui|doi|diem du lich/u.test(
          searchable,
        )
      ) {
        score += 2;
      }
      if (
        theme === 'scenic' &&
        /canh quan|thang canh|check in|anh|sinh thai|bien|thac|ho|nui|doi|vuon|lang sen|sen/u.test(
          searchable,
        )
      ) {
        score += 3;
      } else if (
        theme === 'heritage' &&
        /di tich|lich su|van hoa|den|chua|bao tang|lang|nha luu niem|tam linh/u.test(
          searchable,
        )
      ) {
        score += 3.5;
      } else if (
        theme === 'nature' &&
        /sinh thai|thien nhien|bien|bai tam|dao|thac|rung|vuon quoc gia|hang|suoi|ho|nui/u.test(
          searchable,
        )
      ) {
        score += 3.5;
      }
      if (noteTokens.length > 0) {
        score += this.score(place, normalizedNote, noteTokens) * 1.4;
      }
      return score;
    };

    const buildHighlight = (place: MapPlace): string | null => {
      const raw =
        place.photoSpots?.trim() ||
        place.bestTime?.trim() ||
        place.description?.trim() ||
        null;
      return raw ? this.limitText(raw, 115) : null;
    };

    let expandedRadius = false;
    let effectiveRadiusKm = maxRadiusKm;
    let scoredCandidates: ScoredCandidate[];

    if (selectedStops.length === 0 && userLocation) {
      const userAnchorLabel =
        language === 'en'
          ? 'your location'
          : language === 'lo'
            ? 'ຕຳແໜ່ງຂອງທ່ານ'
            : 'vị trí của bạn';
      const allNearUser: ScoredCandidate[] = candidatePool.map((place) => {
        const distance = this.distanceKm(
          userLocation.lat,
          userLocation.lng,
          place.lat,
          place.lng,
        );
        const scenicScore = scoreScenicPlace(place);
        const proximityFactor =
          theme === 'balanced'
            ? 20 / (1 + distance / 8)
            : 16 / (1 + distance / 12);
        return {
          place,
          distanceKm: Number(distance.toFixed(1)),
          nearestStopId: null,
          nearestStopName: userAnchorLabel,
          onRouteCorridor: false,
          scenicScore,
          totalScore: proximityFactor + scenicScore * 0.85,
          highlight: buildHighlight(place),
        };
      });

      let filteredNearUser = allNearUser;
      if (maxRadiusKm !== null) {
        const withinRadius = allNearUser.filter(
          (candidate) => candidate.distanceKm <= maxRadiusKm,
        );
        if (withinRadius.length >= Math.min(3, limit)) {
          filteredNearUser = withinRadius;
        } else {
          expandedRadius = true;
          effectiveRadiusKm = null;
          filteredNearUser = allNearUser;
        }
      }

      scoredCandidates = filteredNearUser.sort(
        (left, right) =>
          right.totalScore - left.totalScore ||
          left.distanceKm - right.distanceKm,
      );
    } else if (selectedStops.length === 0) {
      const rankedStarters = candidatePool
        .map((place) => ({
          place,
          scenicScore: scoreScenicPlace(place),
        }))
        .sort((left, right) => right.scenicScore - left.scenicScore);
      const starterAnchor = rankedStarters[0].place;
      scoredCandidates = rankedStarters
        .map(({ place, scenicScore }) => {
          const distanceKm =
            place.id === starterAnchor.id
              ? 0
              : this.distanceKm(
                  starterAnchor.lat,
                  starterAnchor.lng,
                  place.lat,
                  place.lng,
                );
          const proximityWeight = 10 / (1 + distanceKm / 15);
          return {
            place,
            distanceKm: Number(distanceKm.toFixed(1)),
            nearestStopId:
              place.id === starterAnchor.id ? null : starterAnchor.id,
            nearestStopName:
              place.id === starterAnchor.id ? null : starterAnchor.name,
            onRouteCorridor: false,
            scenicScore,
            totalScore: scenicScore + proximityWeight,
            highlight: buildHighlight(place),
          };
        })
        .sort(
          (left, right) =>
            right.totalScore - left.totalScore ||
            left.distanceKm - right.distanceKm,
        );
    } else {
      const allScored: ScoredCandidate[] = candidatePool.map((place) => {
        let minStopDistance = Number.POSITIVE_INFINITY;
        let nearestStop: (MapPlace & { lat: number; lng: number }) | null = null;
        for (const stop of selectedStops) {
          const distance = this.distanceKm(
            stop.lat,
            stop.lng,
            place.lat,
            place.lng,
          );
          if (distance < minStopDistance) {
            minStopDistance = distance;
            nearestStop = stop;
          }
        }

        let corridorDistance = Number.POSITIVE_INFINITY;
        if (selectedStops.length >= 2) {
          for (let index = 0; index < selectedStops.length - 1; index += 1) {
            const segmentDistance = this.pointToSegmentDistanceKm(
              place.lat,
              place.lng,
              selectedStops[index].lat,
              selectedStops[index].lng,
              selectedStops[index + 1].lat,
              selectedStops[index + 1].lng,
            );
            if (segmentDistance < corridorDistance) {
              corridorDistance = segmentDistance;
            }
          }
        }

        const onRouteCorridor =
          selectedStops.length >= 2 &&
          corridorDistance <= 6 &&
          corridorDistance < minStopDistance * 0.85;
        const effectiveDistance = Math.min(minStopDistance, corridorDistance);
        const scenicScore = scoreScenicPlace(place);
        const proximityFactor =
          theme === 'balanced'
            ? 18 / (1 + effectiveDistance / 8)
            : 14 / (1 + effectiveDistance / 12);
        const totalScore =
          proximityFactor +
          scenicScore * 0.9 +
          (onRouteCorridor ? 2.5 : 0);

        return {
          place,
          distanceKm: Number(minStopDistance.toFixed(1)),
          nearestStopId: nearestStop?.id ?? null,
          nearestStopName: nearestStop?.name ?? null,
          onRouteCorridor,
          scenicScore,
          totalScore,
          highlight: buildHighlight(place),
        };
      });

      let filtered = allScored;
      if (maxRadiusKm !== null) {
        const withinRadius = allScored.filter(
          (candidate) => candidate.distanceKm <= maxRadiusKm,
        );
        if (withinRadius.length >= Math.min(3, limit)) {
          filtered = withinRadius;
        } else {
          expandedRadius = true;
          effectiveRadiusKm = null;
          filtered = allScored;
        }
      }

      scoredCandidates = filtered.sort(
        (left, right) =>
          right.totalScore - left.totalScore ||
          left.distanceKm - right.distanceKm,
      );
    }

    const topCandidates = scoredCandidates.slice(0, Math.max(limit * 3, 12));
    const defaultReason = (candidate: ScoredCandidate): string => {
      const distanceLabel = candidate.nearestStopName
        ? language === 'en'
          ? `~${candidate.distanceKm} km from ${candidate.nearestStopName}`
          : language === 'lo'
            ? `ຫ່າງຈາກ ${candidate.nearestStopName} ~${candidate.distanceKm} ກມ.`
            : candidate.onRouteCorridor
              ? `Nằm gần tuyến di chuyển (~${candidate.distanceKm} km từ ${candidate.nearestStopName})`
              : `Cách ${candidate.nearestStopName} khoảng ${candidate.distanceKm} km`
        : language === 'en'
          ? 'Featured scenic stop in Nghe An'
          : language === 'lo'
            ? 'ຈຸດທ່ອງທ່ຽວໂດດເດັ່ນໃນແຂວງເງະອານ'
            : 'Điểm du lịch đẹp tiêu biểu tại Nghệ An';
      if (candidate.highlight) {
        return `${distanceLabel}. ${candidate.highlight}`;
      }
      if (candidate.place.type) {
        return `${distanceLabel} · ${candidate.place.type}.`;
      }
      return `${distanceLabel}.`;
    };

    const defaultSummary = (): string => {
      if (selectedStops.length === 0 && userLocation) {
        const radiusNote =
          expandedRadius && maxRadiusKm !== null
            ? language === 'en'
              ? ` Expanded beyond ${maxRadiusKm} km to include the closest scenic spots.`
              : language === 'lo'
                ? ` ຂະຫຍາຍໄລຍະເກີນ ${maxRadiusKm} ກມ. ເພື່ອແນະນຳສະຖານທີ່ໃກ້ທີ່ສຸດ.`
                : ` Đã mở rộng ngoài ${maxRadiusKm} km để chọn các điểm đẹp gần bạn nhất.`
            : '';
        return language === 'en'
          ? `Suggested ${Math.min(limit, topCandidates.length)} scenic destinations near your current location.${radiusNote}`
          : language === 'lo'
            ? `ແນະນຳ ${Math.min(limit, topCandidates.length)} ຈຸດທ່ອງທ່ຽວທີ່ສວຍງາມໃກ້ຕຳແໜ່ງປັດຈຸບັນຂອງທ່ານ.${radiusNote}`
            : `Gợi ý ${Math.min(limit, topCandidates.length)} điểm du lịch đẹp gần vị trí hiện tại của bạn.${radiusNote}`;
      }
      if (selectedStops.length === 0) {
        return language === 'en'
          ? 'Suggested scenic starter route in Nghe An based on database highlights.'
          : language === 'lo'
            ? 'ແນະນຳເສັ້ນທາງທ່ອງທ່ຽວເລີ່ມຕົ້ນທີ່ສວຍງາມໃນແຂວງເງະອານ.'
            : 'Gợi ý cụm điểm du lịch đẹp, dễ kết nối thành lộ trình khởi đầu tại Nghệ An.';
      }
      const radiusNote = expandedRadius && maxRadiusKm !== null
        ? language === 'en'
          ? ` Expanded beyond ${maxRadiusKm} km to include the closest scenic spots.`
          : language === 'lo'
            ? ` ຂະຫຍາຍໄລຍະເກີນ ${maxRadiusKm} ກມ. ເພື່ອແນະນຳສະຖານທີ່ໃກ້ທີ່ສຸດ.`
            : ` Đã mở rộng ngoài ${maxRadiusKm} km để chọn các điểm đẹp gần tuyến nhất.`
        : '';
      return language === 'en'
        ? `Found ${Math.min(limit, topCandidates.length)} scenic stops near your ${selectedStops.length} selected destination(s).${radiusNote}`
        : language === 'lo'
          ? `ພົບ ${Math.min(limit, topCandidates.length)} ຈຸດທ່ອງທ່ຽວທີ່ສວຍງາມໃກ້ກັບ ${selectedStops.length} ຈຸດທີ່ທ່ານເລືອກ.${radiusNote}`
          : `Gợi ý ${Math.min(limit, topCandidates.length)} điểm du lịch đẹp thuận đường gần ${selectedStops.length} điểm bạn đã chọn.${radiusNote}`;
    };

    const geminiResult = await this.generateGeminiRouteSuggestions({
      selectedStops,
      candidates: topCandidates,
      theme,
      profile,
      note,
      limit,
      language,
      fallbackSummary: defaultSummary(),
    });

    const candidateById = new Map(
      topCandidates.map((candidate) => [candidate.place.id, candidate]),
    );
    const chosen: RouteSuggestionItem[] = [];
    const seenIds = new Set<string>();

    for (const pick of geminiResult.picks) {
      if (chosen.length >= limit) break;
      if (seenIds.has(pick.id)) continue;
      const candidate = candidateById.get(pick.id);
      if (!candidate) continue;
      seenIds.add(pick.id);
      chosen.push({
        id: candidate.place.id,
        source: candidate.place.source,
        name: candidate.place.name,
        type: candidate.place.type,
        address: candidate.place.address,
        imageUrl:
          candidate.place.imageUrl ?? candidate.place.images?.[0] ?? null,
        lat: candidate.place.lat,
        lng: candidate.place.lng,
        url: this.buildPlaceDetailUrl(candidate.place),
        distanceKm: candidate.distanceKm,
        nearestStopId: candidate.nearestStopId,
        nearestStopName: candidate.nearestStopName,
        onRouteCorridor: candidate.onRouteCorridor,
        reason: pick.reason || defaultReason(candidate),
        highlight: candidate.highlight,
      });
    }

    for (const candidate of topCandidates) {
      if (chosen.length >= limit) break;
      if (seenIds.has(candidate.place.id)) continue;
      seenIds.add(candidate.place.id);
      chosen.push({
        id: candidate.place.id,
        source: candidate.place.source,
        name: candidate.place.name,
        type: candidate.place.type,
        address: candidate.place.address,
        imageUrl:
          candidate.place.imageUrl ?? candidate.place.images?.[0] ?? null,
        lat: candidate.place.lat,
        lng: candidate.place.lng,
        url: this.buildPlaceDetailUrl(candidate.place),
        distanceKm: candidate.distanceKm,
        nearestStopId: candidate.nearestStopId,
        nearestStopName: candidate.nearestStopName,
        onRouteCorridor: candidate.onRouteCorridor,
        reason: defaultReason(candidate),
        highlight: candidate.highlight,
      });
    }

    return {
      summary: geminiResult.summary || defaultSummary(),
      provider: geminiResult.provider,
      anchorMode,
      warning: geminiResult.warning,
      expandedRadius,
      effectiveRadiusKm,
      suggestions: chosen,
      routeOptimization,
    };
  }

  private async generateGeminiRouteSuggestions(input: {
    selectedStops: (MapPlace & { lat: number; lng: number })[];
    candidates: {
      place: MapPlace & { lat: number; lng: number };
      distanceKm: number;
      nearestStopName: string | null;
      onRouteCorridor: boolean;
      highlight: string | null;
    }[];
    theme: RouteSuggestionTheme;
    profile: RouteTransportProfile;
    note: string;
    limit: number;
    language: SiteLanguage;
    fallbackSummary: string;
  }): Promise<{
    summary: string;
    picks: { id: string; reason: string }[];
    provider: 'gemini' | 'database';
    warning?: string;
  }> {
    const apiKey =
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_API_KEY');
    if (!apiKey) {
      return {
        summary: input.fallbackSummary,
        picks: [],
        provider: 'database',
      };
    }

    const model =
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash';
    const languageName =
      input.language === 'en'
        ? 'English'
        : input.language === 'lo'
          ? 'Lao'
          : 'Vietnamese';
    const selectedText = input.selectedStops.length
      ? input.selectedStops
          .map(
            (stop, index) =>
              `${index + 1}. ${stop.name} (${stop.type ?? 'Điểm du lịch'}, ${stop.address ?? 'Nghệ An'})`,
          )
          .join('\n')
      : 'None yet (recommend a scenic starter cluster).';
    const candidateText = input.candidates
      .slice(0, 14)
      .map((candidate) =>
        [
          `ID: ${candidate.place.id}`,
          `Name: ${candidate.place.name}`,
          `Type: ${candidate.place.type ?? 'N/A'}`,
          `Address: ${candidate.place.address ?? 'N/A'}`,
          `Distance: ${candidate.distanceKm} km${candidate.nearestStopName ? ` from ${candidate.nearestStopName}` : ''}${candidate.onRouteCorridor ? ' (along route corridor)' : ''}`,
          candidate.highlight ? `Highlight: ${candidate.highlight}` : null,
        ]
          .filter(Boolean)
          .join(' | '),
      )
      .join('\n');

    const systemInstruction =
      'You are an official Nghe An tourism route planner AI. ' +
      'Choose the most appealing, scenic, and convenient nearby destinations STRICTLY from the supplied CANDIDATE_PLACES list. ' +
      'Never invent place IDs, names, or facts not present in the supplied records. ' +
      `Respond ONLY with valid JSON in ${languageName}: ` +
      '{"summary":"1-2 short sentences about the recommended nearby route stops","picks":[{"id":"EXACT_ID","reason":"1 concise sentence explaining why this spot is scenic and pairs well with the selected route"}]}. ' +
      `Return up to ${input.limit} picks.`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text:
                      `TRANSPORT: ${input.profile}\n` +
                      `THEME: ${input.theme}\n` +
                      (input.note ? `USER NOTE: ${input.note}\n` : '') +
                      `SELECTED STOPS:\n${selectedText}\n\n` +
                      `CANDIDATE_PLACES:\n${candidateText}`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.25,
              maxOutputTokens: 700,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(15_000),
        },
      );

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(
          `Gemini route suggestion HTTP ${response.status}: ${detail.slice(0, 200)}`,
        );
      }

      const payload = (await response.json()) as {
        candidates?: {
          content?: { parts?: { text?: string }[] };
        }[];
      };
      const rawText = payload.candidates?.[0]?.content?.parts
        ?.map(({ text }) => text ?? '')
        .join('')
        .trim();
      if (!rawText) {
        throw new Error('Gemini returned empty route suggestion JSON.');
      }
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/iu, '')
        .replace(/\s*```$/u, '')
        .trim();
      const parsed = JSON.parse(cleaned) as {
        summary?: unknown;
        picks?: unknown;
      };
      const summary =
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim().slice(0, 400)
          : input.fallbackSummary;
      const picks = Array.isArray(parsed.picks)
        ? parsed.picks
            .filter(
              (item): item is { id: string; reason?: string } =>
                Boolean(
                  item &&
                    typeof item === 'object' &&
                    typeof (item as { id?: unknown }).id === 'string',
                ),
            )
            .map((item) => ({
              id: item.id.trim(),
              reason:
                typeof item.reason === 'string'
                  ? item.reason.trim().slice(0, 240)
                  : '',
            }))
        : [];
      return {
        summary,
        picks,
        provider: 'gemini',
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Gemini route error';
      this.logger.warn(
        `Gemini route suggestion unavailable; using database ranking: ${message}`,
      );
      return {
        summary: input.fallbackSummary,
        picks: [],
        provider: 'database',
        warning:
          input.language === 'en'
            ? 'AI model is temporarily unavailable; suggestions are ranked directly by distance and database highlights.'
            : input.language === 'lo'
              ? 'AI ບໍ່ສາມາດໃຊ້ງານໄດ້ຊົ່ວຄາວ; ລະບົບແນະນຳຕາມໄລຍະທາງ ແລະ ຂໍ້ມູນໃນຖານຂໍ້ມູນ.'
              : 'Đang dùng gợi ý trực tiếp theo tọa độ và độ nổi bật từ CSDL du lịch.',
      };
    }
  }

  private optimizeRouteOrder(
    stops: (MapPlace & { lat: number; lng: number })[],
    profile: RouteTransportProfile,
  ): RouteOptimizationResult {
    const computePathDistance = (
      ordered: (MapPlace & { lat: number; lng: number })[],
    ): number => {
      let total = 0;
      for (let index = 0; index < ordered.length - 1; index += 1) {
        total += this.distanceKm(
          ordered[index].lat,
          ordered[index].lng,
          ordered[index + 1].lat,
          ordered[index + 1].lng,
        );
      }
      return total;
    };

    const currentDistance = computePathDistance(stops);
    let ordered = [stops[0]];
    const remaining = stops.slice(1);
    while (remaining.length > 0) {
      const current = ordered[ordered.length - 1];
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      for (let index = 0; index < remaining.length; index += 1) {
        const distance = this.distanceKm(
          current.lat,
          current.lng,
          remaining[index].lat,
          remaining[index].lng,
        );
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      }
      ordered.push(remaining.splice(bestIndex, 1)[0]);
    }

    // 2-opt refinement keeping starting stop (index 0) fixed
    if (ordered.length >= 4) {
      let improved = true;
      let iterations = 0;
      while (improved && iterations < 20) {
        improved = false;
        iterations += 1;
        for (let i = 1; i < ordered.length - 1; i += 1) {
          for (let j = i + 1; j < ordered.length; j += 1) {
            const candidate = [
              ...ordered.slice(0, i),
              ...ordered.slice(i, j + 1).reverse(),
              ...ordered.slice(j + 1),
            ];
            if (computePathDistance(candidate) + 0.05 < computePathDistance(ordered)) {
              ordered = candidate;
              improved = true;
            }
          }
        }
      }
    }

    const optimizedDistance = computePathDistance(ordered);
    const savedDistance = Math.max(0, currentDistance - optimizedDistance);
    const isAlreadyOptimal = savedDistance < 0.3;
    const effectiveOrder = isAlreadyOptimal ? stops : ordered;
    const effectiveDistance = isAlreadyOptimal
      ? currentDistance
      : optimizedDistance;
    const roadDistanceKm =
      effectiveDistance * (profile === 'walking' ? 1.2 : 1.25);
    const speedKmH = profile === 'walking' ? 4.5 : 38;
    const estimatedMinutes =
      effectiveDistance > 0
        ? Math.max(5, Math.round((roadDistanceKm / speedKmH) * 60))
        : 0;

    return {
      orderedPlaceIds: effectiveOrder.map((stop) => stop.id),
      currentDistanceKm: Number(currentDistance.toFixed(1)),
      optimizedDistanceKm: Number(effectiveDistance.toFixed(1)),
      savedDistanceKm: isAlreadyOptimal ? 0 : Number(savedDistance.toFixed(1)),
      estimatedMinutes,
      isAlreadyOptimal,
    };
  }

  private pointToSegmentDistanceKm(
    lat: number,
    lng: number,
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const cosLat = Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
    const px = lng * cosLat;
    const py = lat;
    const ax = lng1 * cosLat;
    const ay = lat1;
    const bx = lng2 * cosLat;
    const by = lat2;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      return this.distanceKm(lat, lng, lat1, lng1);
    }
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    const projLat = lat1 + t * (lat2 - lat1);
    const projLng = lng1 + t * (lng2 - lng1);
    return this.distanceKm(lat, lng, projLat, projLng);
  }

  private buildPlaceDetailUrl(place: MapPlace): string {
    const feed =
      place.source === 'festivals'
        ? 'le-hoi'
        : place.source === 'cultural-events'
          ? 'su-kien'
          : null;
    if (!feed) return `/chi-tiet/${encodeURIComponent(place.id)}`;
    const query = new URLSearchParams({
      feed,
      record: place.id,
    });
    return `/chi-tiet/${encodeURIComponent(place.name)}?${query.toString()}`;
  }

  private async generateGeminiAnswer(input: {
    question: string;
    length: AssistantLength;
    language: SiteLanguage;
    databaseAnswer: string;
    places: MapPlace[];
    allPlaces: MapPlace[];
    nearbyPrompt?: string;
  }): Promise<{ answer: string; provider: 'gemini' | 'database'; warning?: string }> {
    const apiKey =
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_API_KEY');
    if (!apiKey) {
      return {
        answer: input.databaseAnswer,
        provider: 'database',
      };
    }

    const model =
      this.configService.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash';
    const languageInstruction =
      input.language === 'en'
        ? 'Answer in English.'
        : input.language === 'lo'
          ? 'Answer in Lao.'
          : 'Answer in Vietnamese.';
    const lengthInstruction =
      input.length === 'short'
        ? 'Keep the answer short and concise.'
        : input.length === 'detailed'
          ? 'Give a detailed, structured answer.'
          : 'Give a clear, standard-length answer.';
    const contextPlaces = (input.places.length
      ? input.places
      : input.allPlaces
    ).slice(0, 15);
    const context = contextPlaces
      .map((place) => {
        const facts = this.placeFacts(place, input.language)
          .map(({ title, value }) => `${title}: ${value}`)
          .join('\n');
        return [
          `Record ID: ${place.id}`,
          `Name: ${place.name}`,
          `Type: ${place.type ?? 'Not provided'}`,
          `Address: ${place.address ?? 'Not provided'}`,
          facts ? facts : null,
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n\n');

    const systemInstruction =
      'You are the warm, friendly, official tourism virtual assistant for Nghe An, Vietnam. ' +
      'Answer any user question naturally using ONLY the tourism database records supplied below. ' +
      'Never use general knowledge, web results, guesses, or invented prices, opening hours, addresses, or phone numbers. ' +
      'Always write complete, polite, natural sentences with clear subject and predicate (đầy đủ chủ ngữ, vị ngữ) and begin with a brief, warm lead-in sentence (câu dẫn tự nhiên) connected directly to what the user asked. ' +
      'When helpful, end with one short friendly follow-up sentence inviting the user to explore more details or nearby spots. ' +
      'Write in clean conversational prose without raw Markdown formatting like **bold** or ### headings so the text reads smoothly and sounds natural when read aloud. ' +
      'If the database does not contain an answer, say so politely and ask one short clarifying question ' +
      'when an additional place name, locality, date, budget, or travel preference could resolve it. ' +
      (input.nearbyPrompt
        ? `When the user asks for places near a location, start with a warm lead-in, list only the nearest matching place names, ` +
          `and end with: "${input.nearbyPrompt}" `
        : '') +
      'Before any booking, purchase, reservation, or profile-changing action, ask the user to verify ' +
      'the exact destination, date, number of people, and consent; do not claim the action was completed. ' +
      'Do not output unrelated information. ' +
      languageInstruction +
      ' ' +
      lengthInstruction;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },

// 
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text:
                      `DATABASE RECORDS:\n${context || 'No matching records.'}\n\n` +
                      `DIRECT DATABASE ANSWER FOR REFERENCE:\n${input.databaseAnswer}\n\n` +
                      `USER QUESTION:\n${input.question}`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: input.length === 'detailed' ? 900 : 500,
            },
          }),
          signal: AbortSignal.timeout(20_000),
        },
      );

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(
          `Gemini API returned HTTP ${response.status}: ${detail.slice(0, 300)}`,
        );
      }

      const payload = (await response.json()) as {
        candidates?: {
          content?: { parts?: { text?: string }[] };
        }[];
      };
      const answer = payload.candidates?.[0]?.content?.parts
        ?.map(({ text }) => text?.trim())
        .filter((text): text is string => Boolean(text))
        .join('\n')
        .trim();
      if (!answer) {
        throw new Error('Gemini API returned no text answer.');
      }
      return { answer, provider: 'gemini' };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown Gemini API error';
      this.logger.warn(`Gemini unavailable; using database fallback: ${message}`);
      const warning =
        input.language === 'en'
          ? 'Gemini is temporarily unavailable. This reply is generated directly from the tourism database.'
          : input.language === 'lo'
            ? 'Gemini ບໍ່ສາມາດໃຊ້ງານໄດ້ຊົ່ວຄາວ. ຄຳຕອບນີ້ສ້າງຈາກຖານຂໍ້ມູນການທ່ອງທ່ຽວໂດຍກົງ.'
            : 'Gemini đang tạm thời không khả dụng. Câu trả lời này được tạo trực tiếp từ CSDL du lịch.';
      return {
        answer: input.databaseAnswer,
        provider: 'database',
        warning,
      };
    }
  }

  async synthesizeSpeech(
    text: string,
    language: SiteLanguage = 'vi',
    speechRate = 1,
  ): Promise<{ audioBase64: string; mimeType: string }> {
    const rawText = text.trim();
    if (!rawText) {
      throw new ServiceUnavailableException('Không có nội dung để đọc.');
    }
    if (rawText.length > 5000) {
      throw new ServiceUnavailableException(
        'Nội dung đọc phải có tối đa 5000 ký tự.',
      );
    }

    const spokenText = this.prepareTextForSpeech(rawText, language);
    const normalizedSpeechRate = Math.min(
      5,
      Math.max(0.5, Number(speechRate) || 1),
    );
    const cacheKey = `warm:${language}:${normalizedSpeechRate}:${spokenText}`;
    const cached = this.speechCache.get(cacheKey);
    if (cached) {
      return {
        audioBase64: cached.toString('base64'),
        mimeType: 'audio/mpeg',
      };
    }

    const apiKey =
      this.configService.get<string>('GOOGLE_TTS_API_KEY') ||
      this.configService.get<string>('GEMINI_API_KEY') ||
      this.configService.get<string>('GOOGLE_API_KEY');
    if (apiKey) {
      const configuredVoice =
        this.configService.get<string>('GOOGLE_TTS_VOICE_NAME');
      const voiceCandidates =
        language === 'en'
          ? [
              configuredVoice || 'en-US-Chirp3-HD-Aoede',
              'en-US-Neural2-C',
              'en-US-Chirp3-HD-Achernar',
              'en-US-Wavenet-C',
            ]
          : language === 'lo'
            ? [configuredVoice || 'lo-LA-Wavenet-A']
            : [
                configuredVoice || 'vi-VN-Chirp3-HD-Aoede',
                'vi-VN-Neural2-A',
                'vi-VN-Chirp3-HD-Leda',
                'vi-VN-Wavenet-A',
                'vi-VN-Chirp3-HD-Achernar',
                'vi-VN-Standard-A',
              ];
      const languageCode =
        language === 'en'
          ? 'en-US'
          : language === 'lo'
            ? 'lo-LA'
            : 'vi-VN';

      const uniqueVoices = new Set(voiceCandidates.filter(Boolean));
      for (const voiceName of uniqueVoices) {
        try {
          const isChirp = voiceName.includes('Chirp');
          const effectiveRate = Math.min(
            4,
            Math.max(0.5, normalizedSpeechRate * 0.94),
          );
          const ssml = isChirp
            ? null
            : this.buildSpeechSsml(
                spokenText,
                language,
                normalizedSpeechRate,
              );
          const response = await fetch(
            `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                input: ssml ? { ssml } : { text: spokenText },
                voice: {
                  languageCode,
                  name: voiceName,
                  ssmlGender: 'FEMALE',
                },
                audioConfig: {
                  audioEncoding: 'MP3',
                  ...(isChirp
                    ? { speakingRate: effectiveRate }
                    : { speakingRate: effectiveRate, pitch: -1.2 }),
                },
              }),
              signal: AbortSignal.timeout(20_000),
            },
          );
          if (response.ok) {
            const payload = (await response.json()) as {
              audioContent?: string;
            };
            if (payload.audioContent) {
              const buffer = Buffer.from(payload.audioContent, 'base64');
              this.storeSpeechCache(cacheKey, buffer);
              return {
                audioBase64: payload.audioContent,
                mimeType: 'audio/mpeg',
              };
            }
          }
        } catch (error) {
          this.logger.warn(
            `Google Cloud TTS voice ${voiceName} unavailable: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
        }
      }
    }

    try {
      const locale =
        language === 'en' ? 'en' : language === 'lo' ? 'lo' : 'vi';
      const chunks = this.splitSpeechText(spokenText, 180);
      const buffers: Buffer[] = [];
      for (const chunk of chunks) {
        const url = new URL('https://translate.google.com/translate_tts');
        url.searchParams.set('ie', 'UTF-8');
        url.searchParams.set('client', 'tw-ob');
        url.searchParams.set('tl', locale);
        url.searchParams.set('q', chunk);
        const response = await fetch(url, {
          signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) {
          throw new Error(`TTS fallback returned HTTP ${response.status}`);
        }
        buffers.push(Buffer.from(await response.arrayBuffer()));
      }
      const buffer = Buffer.concat(buffers);
      this.storeSpeechCache(cacheKey, buffer);
      return { audioBase64: buffer.toString('base64'), mimeType: 'audio/mpeg' };
    } catch (error) {
      throw new ServiceUnavailableException(
        `Thiết bị không thể tải giọng đọc: ${error instanceof Error ? error.message : 'Unknown TTS error'}`,
      );
    }
  }

  private prepareTextForSpeech(text: string, language: SiteLanguage): string {
    let cleaned = text
      .replace(/https?:\/\/\S+/gu, '')
      .replace(/[*_`#~✦•▪▸►➤🎙🔊⏹✓📍🛣]/gu, ' ')
      .replace(/[—–·|]/gu, ', ')
      .replace(/\s*->\s*|→/gu, ' đến ')
      .replace(/\n{2,}/gu, '. ')
      .replace(/\n+/gu, '. ');

    if (language === 'vi') {
      cleaned = cleaned
        .replace(/\bCSDL\b/gu, 'cơ sở dữ liệu')
        .replace(/\bTP\.\s*/giu, 'thành phố ')
        .replace(/\bVND\b/giu, 'đồng')
        .replace(/(\d)\s*(?:đ|₫)(?=[\s.,;!?)]|$)/giu, '$1 đồng')
        .replace(/(\d)\s*km(?=[\s.,;!?)]|$)/giu, '$1 ki lô mét')
        .replace(/(\d+)\.\s+/gu, 'Mục $1, ');
    }

    return cleaned
      .replace(/\s*,\s*,+/gu, ', ')
      .replace(/\.\s*\./gu, '.')
      .replace(/\s+/gu, ' ')
      .trim()
      .slice(0, 4800);
  }

  private storeSpeechCache(key: string, buffer: Buffer): void {
    if (this.speechCache.size >= 50) {
      const oldestKey = this.speechCache.keys().next().value;
      if (oldestKey) this.speechCache.delete(oldestKey);
    }
    this.speechCache.set(key, buffer);
  }

  private buildSpeechSsml(
    text: string,
    language: SiteLanguage,
    speechRate = 1,
  ): string {
    const escaped = this.escapeXml(text);
    const languageTag =
      language === 'en' ? 'en-US' : language === 'lo' ? 'lo-LA' : 'vi-VN';
    const sentences = escaped
      .replace(/([.!?])\s+/gu, '$1<break time="360ms"/>')
      .replace(/([;:,])\s+/gu, '$1<break time="200ms"/>')
      .replace(/\n+/gu, '<break time="460ms"/>');
    const warmRate = Math.min(4, Math.max(0.5, speechRate * 0.94));
    return `<speak><prosody rate="${warmRate.toFixed(2)}" pitch="-1st" volume="medium"><lang xml:lang="${languageTag}">${sentences}</lang></prosody></speak>`;
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/gu, '&amp;')
      .replace(/</gu, '&lt;')
      .replace(/>/gu, '&gt;')
      .replace(/"/gu, '&quot;')
      .replace(/'/gu, '&apos;');
  }

  private splitSpeechText(text: string, limit: number): string[] {
    if (text.length <= limit) return [text];
    const chunks: string[] = [];
    let remaining = text;
    while (remaining.length) {
      if (remaining.length <= limit) {
        chunks.push(remaining);
        break;
      }
      let splitAt = remaining.lastIndexOf(' ', limit);
      if (splitAt < limit * 0.6) splitAt = limit;
      chunks.push(remaining.slice(0, splitAt).trim());
      remaining = remaining.slice(splitAt).trim();
    }
    return chunks.filter(Boolean);
  }

  async getConversationHistory(userId: string): Promise<
    {
      role: 'user' | 'assistant';
      content: string;
      language: SiteLanguage;
      sources: TourismAssistantSource[];
      itineraryPlans: TourismAssistantItineraryPlan[];
    }[]
  > {
    try {
      const pool = this.getPool();
      await this.ensureConversationTable(pool);
      const result = await pool.query<{
      role: 'user' | 'assistant';
      content: string;
      language: string;
      sources: unknown;
      itinerary_plans: unknown;
      }>(
      `SELECT role, content, language, sources, itinerary_plans
       FROM ${this.schemaName}.tro_ly_hoi_dap
       WHERE user_id = $1
       ORDER BY created_at ASC, id ASC
       LIMIT 100`,
      [userId],
      );
      return result.rows.map((row) => ({
        role: row.role,
        content: row.content,
        language:
          row.language === 'en' || row.language === 'lo'
            ? row.language
            : 'vi',
        sources: this.readJsonArray<TourismAssistantSource>(row.sources),
        itineraryPlans:
          this.readJsonArray<TourismAssistantItineraryPlan>(
            row.itinerary_plans,
          ),
      }));
    } catch (error) {
      this.logger.warn(
        `Could not load assistant history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      return [];
    }
  }

  async clearConversationHistory(userId: string): Promise<void> {
    try {
      const pool = this.getPool();
      await this.ensureConversationTable(pool);
      await pool.query(
        `DELETE FROM ${this.schemaName}.tro_ly_hoi_dap WHERE user_id = $1`,
        [userId],
      );
      await pool.query(
        `DELETE FROM ${this.schemaName}.tro_ly_tour_draft WHERE user_id = $1`,
        [userId],
      );
    } catch (error) {
      this.logger.warn(
        `Could not clear assistant history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  async saveConversationMessage(
    userId: string,
    role: 'user' | 'assistant',
    content: string,
    language: SiteLanguage,
    sources: TourismAssistantSource[] = [],
    itineraryPlans: TourismAssistantItineraryPlan[] = [],
    itineraryDraftStatus?: 'collecting' | 'completed',
    itineraryRawQuestion?: string,
  ): Promise<void> {
    try {
      const pool = this.getPool();
      await this.ensureConversationTable(pool);
      await pool.query(
        `INSERT INTO ${this.schemaName}.tro_ly_hoi_dap
         (user_id, role, content, language, sources, itinerary_plans)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
        [
          userId,
          role,
          content.slice(0, 5000),
          language,
          JSON.stringify(sources),
          JSON.stringify(itineraryPlans),
        ],
      );
      if (itineraryDraftStatus) {
        const previousDraft =
          await this.getItineraryDraft(userId);
        const rawQuestionValue =
          itineraryDraftStatus === 'collecting' &&
          previousDraft?.status === 'collecting'
            ? `${previousDraft.rawQuestion}\nThông tin bổ sung: ${(itineraryRawQuestion || content).slice(0, 5000)}`
            : (itineraryRawQuestion || content).slice(0, 5000);
        await pool.query(
          `INSERT INTO ${this.schemaName}.tro_ly_tour_draft
           (user_id, status, raw_question, updated_at)
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             status = EXCLUDED.status,
             raw_question = EXCLUDED.raw_question,
             updated_at = NOW()`,
          [
            userId,
            itineraryDraftStatus,
            rawQuestionValue,
          ],
        );
      }
    } catch (error) {
      this.logger.warn(
        `Could not save assistant history: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private get schemaName(): string {
    return this.configService.get<string>('TEST_DB_SCHEMA') || 'public';
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD để lưu lịch sử trợ lý AI.',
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

  private async ensureConversationTable(pool: Pool): Promise<void> {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${this.schemaName}.tro_ly_hoi_dap (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'vi',
        sources JSONB NOT NULL DEFAULT '[]'::jsonb,
        itinerary_plans JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
    );
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${this.schemaName}.tro_ly_tour_draft (
        user_id TEXT PRIMARY KEY,
        status TEXT NOT NULL CHECK (status IN ('collecting', 'completed')),
        raw_question TEXT NOT NULL DEFAULT '',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`,
    );
    await pool.query(
      `CREATE INDEX IF NOT EXISTS tro_ly_hoi_dap_user_created_idx
       ON ${this.schemaName}.tro_ly_hoi_dap (user_id, created_at, id)`,
    );
  }

  private readJsonArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) return value as T[];
    if (typeof value !== 'string') return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }

  private async getShortConversationContext(
    userId: string,
  ): Promise<{ role: 'user' | 'assistant'; content: string }[]> {
    try {
      const pool = this.getPool();
      await this.ensureConversationTable(pool);
      const result = await pool.query<{
        role: 'user' | 'assistant';
        content: string;
      }>(
        `SELECT role, content
         FROM ${this.schemaName}.tro_ly_hoi_dap
         WHERE user_id = $1
         ORDER BY created_at DESC, id DESC
         LIMIT 12`,
        [userId],
      );
      return result.rows.reverse();
    } catch {
      return [];
    }
  }

  private resolveConversationQuestion(
    question: string,
    context: { role: 'user' | 'assistant'; content: string }[],
  ): string {
    const normalizedQuestion = this.normalize(question);
    const needsContext =
      /\b(o do|do|no|nha nay|noi nay|dia diem nay|dia diem do|day|ca 3|noi thu|thu)\b|\bgia ve.*(o do|no|do|nay|nay)\b|\b(anh|video|hinh)\s+(nao|do|nha nay)\b/u.test(
        normalizedQuestion,
      );
    const isShortFollowUp =
      normalizedQuestion.split(' ').length <= 7;
    if (!needsContext && !isShortFollowUp) return question;

    const recentAssistant = [...context]
      .reverse()
      .find((item) => item.role === 'assistant');
    if (!recentAssistant) return question;
    const placeNames =
      recentAssistant.content
        .split('\n')
        .map((line) =>
          line
            .replace(/^\d+\.\s*/u, '')
            .replace(/\s+[—-].*$/u, '')
            .trim(),
        )
        .filter(
          (line) =>
            line.length >= 4 &&
            line.length <= 180 &&
            !/^(ngay|lưu trú|kiểm tra|thong tin|giải pháp|giá vé)/iu.test(
              line,
            ),
        )
        .slice(0, 10);
    const recentTopic =
      placeNames.length
        ? placeNames.join(', ')
        : recentAssistant.content.slice(0, 600);
    return `${recentTopic}\nCâu hỏi tiếp theo: ${question}`;
  }

  private async getItineraryDraft(
    userId: string,
  ): Promise<TourismAssistantItineraryDraft | null> {
    try {
      const pool = this.getPool();
      await this.ensureConversationTable(pool);
      const result = await pool.query<{
        status: 'collecting' | 'completed';
        raw_question: string;
      }>(
        `SELECT status, raw_question
         FROM ${this.schemaName}.tro_ly_tour_draft
         WHERE user_id = $1
         LIMIT 1`,
        [userId],
      );
      const row = result.rows[0];
      if (!row) return null;
      return {
        status: row.status,
        rawQuestion: row.raw_question,
      };
    } catch {
      return null;
    }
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

  private buildConversationalDatabaseAnswer(input: {
    language: SiteLanguage;
    nearbyBrowse: boolean;
    localityBrowse: boolean;
    addressQuestion: boolean;
    intent?: { terms: string[]; titles: string[] };
    recommendations: boolean;
    answerBody: string;
    nearbyPrompt: string;
    focusedCount: number;
    primaryPlaceName: string | null;
  }): string {
    if (input.language === 'en') {
      if (input.nearbyBrowse) {
        return `Hello! Based on your tourism database, here are the nearest destinations to the location you asked about:\n\n${input.answerBody}\n\n${input.nearbyPrompt}`;
      }
      if (input.localityBrowse) {
        return `Hello! Based on your tourism database, here are the places to visit in the area you asked about:\n\n${input.answerBody}`;
      }
      return `Hello! Based on your tourism database, I found the following information for you:\n\n${input.answerBody}`;
    }

    if (input.language === 'lo') {
      if (input.nearbyBrowse) {
        return `ສະບາຍດີ! ອີງຕາມຖານຂໍ້ມູນການທ່ອງທ່ຽວ, ນີ້ແມ່ນສະຖານທີ່ທ່ອງທ່ຽວທີ່ໃກ້ທີ່ສຸດ:\n\n${input.answerBody}\n\n${input.nearbyPrompt}`;
      }
      if (input.localityBrowse) {
        return `ສະບາຍດີ! ອີງຕາມຖານຂໍ້ມູນການທ່ອງທ່ຽວ, ສະຖານທີ່ໃນພື້ນທີ່ທີ່ທ່ານຖາມມີດັ່ງນີ້:\n\n${input.answerBody}`;
      }
      return `ສະບາຍດີ! ອີງຕາມຖານຂໍ້ມູນການທ່ອງທ່ຽວຂອງທ່ານ, ຂ້ອຍພົບຂໍ້ມູນດັ່ງນີ້:\n\n${input.answerBody}`;
    }

    if (input.nearbyBrowse) {
      return `Chào bạn, mình đã tra cứu dữ liệu du lịch Nghệ An và tổng hợp các địa điểm gần nhất từ vị trí bạn đang hỏi:\n\n${input.answerBody}\n\n${input.nearbyPrompt}`;
    }
    if (input.localityBrowse) {
      return `Chào bạn, theo dữ liệu du lịch Nghệ An hiện có, khu vực bạn đang quan tâm có các địa điểm sau:\n\n${input.answerBody}`;
    }

    let leadIn: string;
    if (input.addressQuestion && input.primaryPlaceName) {
      leadIn = `Chào bạn, về vị trí và địa chỉ của ${input.primaryPlaceName}, mình đã tra cứu từ dữ liệu du lịch Nghệ An và gửi tới bạn thông tin cụ thể như sau:`;
    } else if (input.intent) {
      const detailLabel =
        DETAIL_LABELS[input.intent.titles[0]]?.vi ?? 'thông tin bạn quan tâm';
      leadIn = input.primaryPlaceName
        ? `Chào bạn, liên quan đến ${detailLabel} tại ${input.primaryPlaceName}, mình đã kiểm tra dữ liệu du lịch Nghệ An và ghi nhận như sau:`
        : `Chào bạn, về ${detailLabel} bạn đang tìm hiểu, dữ liệu du lịch Nghệ An ghi nhận thông tin như sau:`;
    } else if (input.recommendations) {
      leadIn = `Chào bạn, để giúp bạn dễ dàng chọn điểm tham quan phù hợp, mình xin gợi ý ${input.focusedCount > 1 ? 'một số địa điểm tiêu biểu' : 'một điểm đến nổi bật'} từ dữ liệu du lịch Nghệ An như sau:`;
    } else {
      leadIn = `Chào bạn, dựa trên câu hỏi của bạn và dữ liệu thực tế từ hệ thống Du lịch Nghệ An, mình xin gửi đến bạn thông tin chi tiết như sau:`;
    }

    const closing =
      input.addressQuestion || input.intent
        ? 'Nếu bạn cần hỏi thêm về đường đi, thời điểm tham quan đẹp hoặc các điểm du lịch gần đó, bạn cứ nhắn cho mình nhé!'
        : 'Nếu bạn muốn xem thêm giá vé, hình ảnh thực tế hoặc nhờ mình gợi ý lộ trình kết hợp các điểm lân cận, bạn hãy hỏi tiếp nhé!';

    return `${leadIn}\n\n${input.answerBody}\n\n${closing}`;
  }

  private score(
    place: MapPlace,
    question: string,
    tokens: string[],
    conceptExpansions: string[] = [],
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
      else if (searchable.includes(token)) score += 1.5;
    }
    for (const expansion of conceptExpansions) {
      if (name.includes(expansion)) score += 4;
      else if (address.includes(expansion)) score += 2.5;
      else if (searchable.includes(expansion)) score += 2;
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
      if (language === 'vi') {
        lines[0] = `${index + 1}. ${place.name}${place.type ? ` thuộc loại hình ${place.type}.` : '.'}`;
      }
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
      if (language === 'vi') {
        const typeClause = place.type
          ? ` là điểm thuộc loại hình ${place.type}`
          : ' là một điểm du lịch tại Nghệ An';
        const locationClause = place.address
          ? `, tọa lạc tại ${place.address}.`
          : '.';
        lines[0] = `${index + 1}. ${place.name}${typeClause}${locationClause}`;
        if (place.description) {
          const descriptionLimit = length === 'short' ? 200 : 380;
          lines.push(
            `Nơi đây nổi bật với: ${this.limitText(place.description, descriptionLimit)}`,
          );
        }
        if (place.bestTime && length !== 'short') {
          lines.push(
            `Thời điểm tham quan đẹp nhất mà bạn nên cân nhắc là ${this.limitText(place.bestTime, 140)}.`,
          );
        }
        if (!place.description && !place.address) {
          lines.push(
            'Hiện tại, cơ sở dữ liệu chưa cập nhật thêm mô tả hoặc địa chỉ chi tiết cho địa điểm này.',
          );
        }
      } else {
        if (place.description) {
          const descriptionLimit = length === 'short' ? 180 : 360;
          lines.push(this.limitText(place.description, descriptionLimit));
        }
        if (place.address) {
          lines.push(`Location: ${place.address}`);
        }
        if (!place.description && !place.address) {
          lines.push(
            'No description or address is available in the database.',
          );
        }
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

  private buildItinerary(
    normalizedQuestion: string,
    originalQuestion: string,
    places: MapPlace[],
    language: SiteLanguage,
    variant = 0,
  ):
    | {
        body: string;
        sources: TourismAssistantSource[];
        placeIds: string[];
        title: string;
        summary: string;
      }
    | null {
    const dayMatch =
      originalQuestion.match(/(\d+)\s*(ngay|ngày|day)/iu) ||
      originalQuestion.match(/(\d+)\s*(dem|đêm|night)/iu);
    const nightMatch =
      originalQuestion.match(/(\d+)\s*(dem|đêm|night)/iu);
    const days = dayMatch ? Math.min(Math.max(Number(dayMatch[1]), 1), 7) : null;
    const nights =
      nightMatch
        ? Math.min(Math.max(Number(nightMatch[1]), 0), 6)
        : days
          ? Math.max(days - 1, 0)
          : null;
    const budgetMatch = originalQuestion.match(
      /(\d+(?:[.,]\d+)?)\s*(triệu|trieu|million|m(?:\s|$))/iu,
    );
    const budgetVnd = budgetMatch
      ? Math.round(
          Number(budgetMatch[1].replace(',', '.')) *
            (budgetMatch[2]?.toLocaleLowerCase().startsWith('m')
              ? 1_000_000
              : 1_000_000),
        )
      : null;
    const people = this.extractTravelerCount(originalQuestion);
    const stopCount = this.extractPlaceStopCount(originalQuestion);

    if (
      !days ||
      budgetVnd === null ||
      people === null
    ) {
      let missingQuestion:
        | { vi: string; en: string; lo: string }
        | undefined;
      if (!days) {
        missingQuestion = {
          vi: 'Bạn đi bao lâu? Ví dụ: 2 ngày 1 đêm hoặc 3 ngày 2 đêm.',
          en: 'How long will you travel? For example: 2 days 1 night or 3 days 2 nights.',
          lo: 'ທ່ານຈະທ່ອງທ່ຽວດົນສໍ່າໃດ? ຕົວຢ່າງ: 2 ມື້ 1 ຄືນ ຫຼື 3 ມື້ 2 ຄືນ.',
        };
      } else if (budgetVnd === null) {
        missingQuestion = {
          vi: 'Ngân sách của bạn là bao nhiêu? Ví dụ: 5 triệu, 10 triệu hoặc 15 triệu cho cả đoàn.',
          en: 'What is your budget? For example: 5 million, 10 million, or 15 million VND for the group.',
          lo: 'ງົບປະມານຂອງທ່ານເທົ່າໃດ? ຕົວຢ່າງ: 5 ລ້ານ, 10 ລ້ານ ຫຼື 15 ລ້ານ VND.',
        };
      } else if (people === null) {
        missingQuestion = {
          vi: 'Đoàn đi có bao nhiêu người?',
          en: 'How many people are traveling?',
          lo: 'ມີຈຳນວນຄົນເດີນທາງທັງໝົດຈັກຄົນ?',
        };
      } else if (stopCount === null) {
        missingQuestion = {
          vi: 'Bạn muốn tham quan khoảng bao nhiêu điểm du lịch trong chuyến này?',
          en: 'How many tourist places would you like to visit?',
          lo: 'ທ່ານຕ້ອງການໄປຢ້ຽມຊົມຈັກສະຖານທີ່?',
        };
      }
      if (language === 'en') {
        return {
          body:
            missingQuestion?.en ??
            'Please specify the remaining trip details.',
          sources: [],
          placeIds: [],
          title: 'Itinerary details needed',
          summary: 'More trip details are required.',
        };
      }
      if (language === 'lo') {
        return {
          body:
            missingQuestion?.lo ??
            'ກະລຸນາບອກຂໍ້ມູນທີ່ເຫຼືອຂອງການເດີນທາງ.',
          sources: [],
          placeIds: [],
          title: 'ຕ້ອງການລາຍລະອຽດເພີ່ມ',
          summary: 'ຕ້ອງການຂໍ້ມູນການທ່ອງທ່ຽວເພີ່ມ.',
        };
      }
      return {
        body:
          missingQuestion?.vi ??
          'Bạn vui lòng cho biết thêm thông tin còn thiếu.',
        sources: [],
        placeIds: [],
        title: 'Cần bổ sung thông tin',
        summary: 'Cần thêm số ngày, đêm, ngân sách, số người và điểm xuất phát.',
      };
    }

    const travelerCount = people;
    const destinations = places.filter(
      (place) =>
        place.group === 'destinations' &&
        place.status !== 'Ngừng hoạt động',
    );
    if (!destinations.length) {
      return null;
    }

    const origin =
      destinations.find((place) =>
        normalizedQuestion.includes(this.normalize(place.name)),
      ) ??
      destinations.find((place) =>
        this.normalize(this.placeLocation(place)).includes('vinh'),
      ) ??
      destinations.find((place) => place.lat !== null && place.lng !== null) ??
      destinations[0];

    const routePlaces = [...destinations]
      .filter((place) => place.id !== origin.id)
      .sort((left, right) => {
        const leftDistance =
          origin.lat !== null &&
          origin.lng !== null &&
          left.lat !== null &&
          left.lng !== null
            ? this.distanceKm(origin.lat, origin.lng, left.lat, left.lng)
            : Number.POSITIVE_INFINITY;
        const rightDistance =
          origin.lat !== null &&
          origin.lng !== null &&
          right.lat !== null &&
          right.lng !== null
            ? this.distanceKm(origin.lat, origin.lng, right.lat, right.lng)
            : Number.POSITIVE_INFINITY;
        if (variant === 1) {
          const typeDifference =
            this.normalize(left.type ?? '').localeCompare(
              this.normalize(right.type ?? ''),
            );
          return typeDifference || leftDistance - rightDistance;
        }
        if (variant === 2) {
          const rightDistanceValue =
            rightDistance === Number.POSITIVE_INFINITY ? 100_000 : rightDistance;
          const leftDistanceValue =
            leftDistance === Number.POSITIVE_INFINITY ? 100_000 : leftDistance;
          return rightDistanceValue - leftDistanceValue;
        }
        return leftDistance - rightDistance;
      })
      .slice(
        0,
        stopCount
          ? Math.min(stopCount, 10)
          : Math.min(days * 2, 8),
      );

    const stops = [...routePlaces];
    const dailyStops: MapPlace[][] = Array.from(
      { length: days },
      (_, day) => {
        const groupSize =
          Math.ceil(stops.length / Math.max(days, 1));
        return stops.slice(
          day * groupSize,
          Math.min((day + 1) * groupSize, stops.length),
        );
      },
    ).filter((dayStops) => dayStops.length > 0);

    const lines: string[] = [];
    lines.push(
      language === 'en'
        ? `Requested: ${days} day(s), ${nights} night(s), ${travelerCount} people, budget ${this.formatVnd(budgetVnd, language)}.`
        : language === 'lo'
          ? `ຄຳຮ້ອງ: ${days} ມື້, ${nights} ຄືນ, ${travelerCount} ຄົນ, ງົບ ${this.formatVnd(budgetVnd, language)}.`
          : `Thông tin: ${days} ngày ${nights} đêm, ${travelerCount} người, ngân sách ${this.formatVnd(budgetVnd, language)}.`,
    );

    let previous = origin;
    let totalDistanceKm = 0;
    for (let dayIndex = 0; dayIndex < dailyStops.length; dayIndex += 1) {
      lines.push(
        language === 'en'
          ? `Day ${dayIndex + 1}:`
          : `Ngày ${dayIndex + 1}:`,
      );
      const dayPlaces = dailyStops[dayIndex] ?? [];
      if (!dayPlaces.length) {
        lines.push(
          language === 'en'
            ? '- Free time or a day for a destination not yet covered.'
            : '- Thời gian tự do hoặc bổ sung địa điểm chưa nêu trong CSDL.',
        );
        continue;
      }
      dayPlaces.forEach((place, stopIndex) => {
        let distanceKm: number | null = null;
        if (
          previous.lat !== null &&
          previous.lng !== null &&
          place.lat !== null &&
          place.lng !== null
        ) {
          distanceKm = this.distanceKm(
            previous.lat,
            previous.lng,
            place.lat,
            place.lng,
          );
          totalDistanceKm += distanceKm;
        }
        const distanceText =
          distanceKm === null
            ? language === 'en'
              ? 'route distance not available'
              : 'chưa có khoảng cách trong CSDL'
            : language === 'en'
              ? `${distanceKm.toFixed(1)} km from the previous stop`
              : `${distanceKm.toFixed(1)} km từ điểm trước`;
        const durationText =
          distanceKm === null
            ? ''
            : ` · Ước tính ${Math.max(10, Math.round((distanceKm / 40) * 60))} phút`;
        const ticket = this.findDatabasePrice(place, ['gia ve', 'gia ve rieng', 'ticket']);
        const ticketText =
          ticket ||
          (language === 'en'
            ? 'Admission price not available in the database'
            : 'CSDL chưa có giá vé');
        lines.push(
          `${stopIndex + 1}. ${place.name} — ${distanceText}${durationText}\n   ${
            language === 'en' ? 'Admission' : 'Giá vé'
          }: ${ticketText}`,
        );
        previous = place;
      });
    }

    const accommodation = places.find(
      (place) =>
        place.group === 'services' &&
        /luu tru|khach san|nha nghi|hotel|accommodation|homestay/iu.test(
          `${place.type ?? ''} ${place.name}`,
        ),
    );
    if (accommodation) {
      const roomPrice = this.findDatabasePrice(accommodation, [
        'gia',
        'muc gia',
        'price',
        'rate',
      ]);
      lines.push(
        language === 'en'
          ? `Accommodation record: ${accommodation.name}${roomPrice ? ` — ${roomPrice}` : ' — price not available in the database'}`
          : `Lưu trú tham khảo: ${accommodation.name}${roomPrice ? ` — ${roomPrice}` : ' — CSDL chưa có mức giá'}`,
      );
    } else {
      lines.push(
        language === 'en'
          ? 'Accommodation: no matching hotel or lodging record is available in the database.'
          : 'Lưu trú: CSDL hiện chưa có khach sạn/homestay/lưu trú phù hợp.',
      );
    }

    const estimatedTicketCost = routePlaces.reduce((total, place) => {
      return total + this.extractVndAmount(
        this.findDatabasePrice(place, ['gia ve', 'gia ve rieng', 'ticket']),
      ) * travelerCount;
    }, 0);
    const estimatedMealCost = travelerCount * 250_000 * days;
    const estimatedTransportCost = Math.max(300_000, totalDistanceKm * 8_000);
    const estimatedTotal =
      estimatedTicketCost + estimatedMealCost + estimatedTransportCost;
    lines.push(
      language === 'en'
        ? `Budget check: known admission fees in the database = ${this.formatVnd(estimatedTicketCost, language)}; transport/meal estimates = ${this.formatVnd(estimatedMealCost + estimatedTransportCost, language)}; estimated total = ${this.formatVnd(estimatedTotal, language)}.`
        : `Kiểm tra ngân sách: vé đã đọc trong CSDL = ${this.formatVnd(estimatedTicketCost, language)}; ước tính ăn uống/di chuyển = ${this.formatVnd(estimatedMealCost + estimatedTransportCost, language)}; tổng ước tính = ${this.formatVnd(estimatedTotal, language)}${estimatedTotal <= budgetVnd ? ' — phù hợp ngân sách.' : ' — có thể vượt ngân sách.'}`,
    );

    const sourcePlaces = routePlaces.slice(0, 8);
    const titles =
      language === 'en'
        ? ['Closest and budget-friendly', 'Balanced discovery', 'Extended exploration']
        : language === 'lo'
          ? ['ກະທັດຮັດແລະປະຢັດ', 'ທ່ອງທ່ຽວສົມດຸນ', 'ຂະຫຍາຍການຄົ້ນຫາ']
          : ['Tiết kiệm & gần nhau', 'Cân bằng trải nghiệm', 'Khám phá mở rộng'];
    const summaries =
      language === 'en'
        ? ['Minimum travel distance and lower estimated cost.', 'A balanced mix of nearby and notable places.', 'A wider selection of destinations and experiences.']
        : language === 'lo'
          ? ['ໄລຍະທາງໜ້ອຍທີ່ສຸດ ແລະ ຄ່າໃຊ້ຈ່າຍຕ່ຳ.', 'ປະສົມທີ່ສົມດຸນລະຫວ່າງສະຖານທີ່ໃກ້ ແລະ ໂດດເດັ່ນ.', 'ເລືອກສະຖານທີ່ທີ່ກວ້າງຂຶ້ນ.']
          : ['Ít di chuyển nhất, ước tính chi phí thấp.', 'Cân bằng địa điểm nổi bật và quãng đường.', 'Mở rộng trải nghiệm, ưu tiên đa dạng địa điểm.'];
    return {
      body: lines.join('\n'),
      title: titles[variant] ?? titles[0],
      summary: summaries[variant] ?? summaries[0],
      placeIds: [
        ...new Set([
          ...dailyStops
            .flatMap((dayPlaces) => dayPlaces)
            .map((place) => place.id),
        ]),
      ].slice(0, 10),
      sources: sourcePlaces.map((place) => ({
        id: place.id,
        name: place.name,
        type: place.type,
        address: place.address,
        url: `/chi-tiet/${encodeURIComponent(place.id)}`,
      })),
    };
  }

  private findDatabasePrice(
    place: MapPlace,
    terms: string[],
  ): string | null {
    const facts = this.placeFacts(place, 'vi');
    const match = facts.find(({ key, title, value }) =>
      terms.some(
        (term) =>
          this.normalize(title).includes(this.normalize(term)) ||
          this.normalize(key).includes(this.normalize(term)),
      ) && value.trim().length > 0,
    );
    return match?.value ?? null;
  }

  private extractVndAmount(value: string | null): number {
    if (!value) return 0;
    const normalized = value.toLocaleLowerCase('vi');
    if (/mien phi|free|0\s*(dong|vnd|₫)/iu.test(normalized)) return 0;
    const match = normalized.match(/(\d+(?:[.,]\d+)?)\s*(trieu|triệu|nghin|ngàn|ngan|k|000|đ|dong|vnd)/iu);
    if (!match) {
      const plainNumber = normalized.match(/(\d{3,})/u);
      return plainNumber ? Number(plainNumber[1].replace(/\D/gu, '')) : 0;
    }
    const number = Number(match[1].replace(',', '.'));
    if (/trieu|triệu|m/iu.test(match[2])) return number * 1_000_000;
    if (/nghin|ngàn|ngan|k/iu.test(match[2])) return number * 1_000;
    if (/000/iu.test(match[2])) return number * 1000;
    return number;
  }

  private formatVnd(value: number, language: SiteLanguage): string {
    if (language === 'en') {
      return `${(value / 1_000_000).toFixed(value % 1_000_000 ? 1 : 0)} million VND`;
    }
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(value);
  }

  private getPlaceMedia(place: MapPlace): TourismAssistantMedia[] {
    const media: TourismAssistantMedia[] = [];
    const seen = new Set<string>();
    const add = (
      type: TourismAssistantMedia['type'],
      url: string | null | undefined,
      title: string | null = null,
      thumbnail: string | null = null,
    ) => {
      const cleanUrl = typeof url === 'string' ? url.trim() : '';
      if (!cleanUrl) return;
      const normalizedUrl = this.normalizeMediaUrl(cleanUrl);
      if (seen.has(`${type}:${normalizedUrl}`)) return;
      seen.add(`${type}:${normalizedUrl}`);
      media.push({ type, url: normalizedUrl, title, thumbnail });
    };
    add('image', place.imageUrl, place.name);
    (place.images ?? []).forEach((url) =>
      add('image', url, place.name),
    );
    (place.coverImages ?? []).forEach((url) =>
      add('image', url, place.name),
    );
    (place.sectionImages ?? []).forEach((item) =>
      add('image', item.url, place.name),
    );
    (place.sectionMedia ?? []).forEach((item) => {
      add(
        item.type === 'video' ? 'video' : 'image',
        item.url,
        place.name,
        item.thumbnail,
      );
    });
    (place.media ?? []).forEach((item) =>
      add(item.type, item.url, item.title, item.thumbnail),
    );
    return media.slice(0, 12);
  }

  private normalizeMediaUrl(value: string): string {
    const clean = value.trim();
    try {
      const url = new URL(clean, 'http://localhost');
      url.search = '';
      url.hash = '';
      if (url.origin === 'http://localhost') {
        return url.pathname;
      }
      return url.toString();
    } catch {
      return clean.split(/[?#]/u)[0];
    }
  }

  private extractTravelerCount(question: string): number | null {
    const text = this.normalize(question);
    const numericMatch =
      text.match(/(\d+)\s*(nguoi|nguoi lon|tre em|khach|person|people)/u);
    if (numericMatch) {
      return Math.min(Math.max(Number(numericMatch[1]), 1), 20);
    }
    if (
      /\bmot minh\b|\b1 minh\b|\bchi minh\b|\bmot nguoi\b|\bmot\n|minh di mot minh|solo|mot khach|don hanh/u.test(
        text,
      )
    ) {
      return 1;
    }
    const wordNumber: Record<string, number> = {
      mot: 1,
      hai: 2,
      ba: 3,
      bon: 4,
      nam: 5,
      sau: 6,
      bay: 7,
      tam: 8,
      chin: 9,
      muoi: 10,
    };
    const wordMatch = text.match(
      /\b(mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\s+(nguoi|nguoi lon|tre em|khach)\b/u,
    );
    if (wordMatch) {
      return wordNumber[wordMatch[1]] ?? null;
    }
    if (
      /\bgia dinh\b|\bca nha\b|\bca ho\b|\bcung gia dinh\b|\bbon phuong\b|\bdoan\b/u.test(
        text,
      )
    ) {
      return 4;
    }
    if (
      /\bdoi ban\b|\bcap doi\b|\bhai nguoi\b|\b2 nguoi\b/u.test(text)
    ) {
      return 2;
    }
    return null;
  }

  private extractPlaceStopCount(question: string): number | null {
    const text = this.normalize(question);
    const directMatch = text.match(
      /(\d+)\s*(diem|dia diem|noi|destinations|places|stops)/u,
    );
    if (directMatch) {
      return Math.min(Math.max(Number(directMatch[1]), 1), 10);
    }
    if (
      /\bkhoang\s+(mot|hai|ba|bon|nam)\s+(diem|dia diem)\b/u.test(text)
    ) {
      const words: Record<string, number> = {
        mot: 1,
        hai: 2,
        ba: 3,
        bon: 4,
        nam: 5,
      };
      const match = text.match(
        /\bkhoang\s+(mot|hai|ba|bon|nam)\s+(diem|dia diem)\b/u,
      );
      return match ? words[match[1]] ?? null : null;
    }
    return null;
  }

  private limitText(value: string, limit: number): string {
    const text = value.trim();
    if (text.length <= limit) return text;
    const excerpt = text.slice(0, limit);
    const lastSpace = excerpt.lastIndexOf(' ');
    return `${excerpt.slice(0, lastSpace > limit * 0.7 ? lastSpace : limit).trimEnd()}…`;
  }

  private distanceKm(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const radians = (value: number) => (value * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const latitudeDelta = radians(lat2 - lat1);
    const longitudeDelta = radians(lng2 - lng1);
    const firstLatitude = radians(lat1);
    const secondLatitude = radians(lat2);
    const haversine =
      Math.sin(latitudeDelta / 2) ** 2 +
      Math.cos(firstLatitude) *
        Math.cos(secondLatitude) *
        Math.sin(longitudeDelta / 2) ** 2;
    return (
      earthRadiusKm *
      2 *
      Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
    );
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
