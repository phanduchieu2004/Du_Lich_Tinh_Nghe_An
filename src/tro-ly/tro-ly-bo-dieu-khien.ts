import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  TourismAssistantService,
  type AssistantLength,
  type RouteSuggestionTheme,
  type RouteTransportProfile,
} from './tro-ly-dich-vu.js';
import {
  parseSiteLanguage,
  type SiteLanguage,
} from '../ngon-ngu/ngon-ngu-dich-vu.js';
import { UserSessionGuard } from '../user-auth/nguoi-dung-xac-thuc-bo-dieu-khien.js';
import type {
  UserAuthenticatedRequest,
} from '../user-auth/nguoi-dung-xac-thuc-bo-dieu-khien.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import type { Request } from 'express';

@Controller('api/tro-ly-du-lich')
export class TourismAssistantController {
  constructor(
    private readonly assistantService: TourismAssistantService,
    private readonly userAuthService: UserAuthService,
  ) {}

  @Post('goi-y-lo-trinh')
  suggestRoute(@Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu gợi ý lộ trình không hợp lệ.');
    }

    const payload = body as Record<string, unknown>;
    const rawSelected = payload.selectedPlaceIds;
    if (
      rawSelected !== undefined &&
      (!Array.isArray(rawSelected) ||
        rawSelected.some((item) => typeof item !== 'string'))
    ) {
      throw new BadRequestException('Danh sách điểm đã chọn không hợp lệ.');
    }
    const selectedPlaceIds = Array.isArray(rawSelected)
      ? (rawSelected as string[]).slice(0, 10)
      : [];

    const rawExclude = payload.excludePlaceIds;
    if (
      rawExclude !== undefined &&
      (!Array.isArray(rawExclude) ||
        rawExclude.some((item) => typeof item !== 'string'))
    ) {
      throw new BadRequestException('Danh sách điểm loại trừ không hợp lệ.');
    }
    const excludePlaceIds = Array.isArray(rawExclude)
      ? (rawExclude as string[]).slice(0, 500)
      : [];

    let userLocation: { lat: number; lng: number } | null = null;
    if (payload.userLocation !== undefined && payload.userLocation !== null) {
      if (
        typeof payload.userLocation !== 'object' ||
        Array.isArray(payload.userLocation)
      ) {
        throw new BadRequestException('Tọa độ vị trí hiện tại không hợp lệ.');
      }
      const loc = payload.userLocation as Record<string, unknown>;
      if (
        typeof loc.lat !== 'number' ||
        typeof loc.lng !== 'number' ||
        !Number.isFinite(loc.lat) ||
        !Number.isFinite(loc.lng) ||
        loc.lat < -90 ||
        loc.lat > 90 ||
        loc.lng < -180 ||
        loc.lng > 180
      ) {
        throw new BadRequestException('Tọa độ vị trí hiện tại không hợp lệ.');
      }
      userLocation = { lat: loc.lat, lng: loc.lng };
    }

    let profile: RouteTransportProfile = 'driving';
    if (payload.profile !== undefined) {
      if (payload.profile !== 'driving' && payload.profile !== 'walking') {
        throw new BadRequestException('Phương tiện di chuyển không hợp lệ.');
      }
      profile = payload.profile;
    }

    let theme: RouteSuggestionTheme = 'scenic';
    if (payload.theme !== undefined) {
      if (
        payload.theme !== 'all' &&
        payload.theme !== 'scenic' &&
        payload.theme !== 'heritage' &&
        payload.theme !== 'nature' &&
        payload.theme !== 'balanced'
      ) {
        throw new BadRequestException('Chủ đề gợi ý lộ trình không hợp lệ.');
      }
      theme = payload.theme;
    }

    let maxRadiusKm: number | null = 25;
    if (payload.maxRadiusKm !== undefined) {
      if (payload.maxRadiusKm === null) {
        maxRadiusKm = null;
      } else if (
        typeof payload.maxRadiusKm === 'number' &&
        Number.isFinite(payload.maxRadiusKm) &&
        payload.maxRadiusKm > 0 &&
        payload.maxRadiusKm <= 300
      ) {
        maxRadiusKm = payload.maxRadiusKm;
      } else {
        throw new BadRequestException('Bán kính gợi ý không hợp lệ.');
      }
    }

    let note: string | undefined;
    if (payload.note !== undefined) {
      if (typeof payload.note !== 'string' || payload.note.length > 200) {
        throw new BadRequestException('Ghi chú gợi ý tối đa 200 ký tự.');
      }
      note = payload.note;
    }

    let limit = 5;
    if (payload.limit !== undefined) {
      if (
        typeof payload.limit !== 'number' ||
        !Number.isFinite(payload.limit) ||
        payload.limit < 1 ||
        payload.limit > 8
      ) {
        throw new BadRequestException('Số lượng gợi ý phải từ 1 đến 8.');
      }
      limit = Math.round(payload.limit);
    }

    let language: SiteLanguage = 'vi';
    if (payload.language !== undefined) {
      if (typeof payload.language !== 'string') {
        throw new BadRequestException('Ngôn ngữ không hợp lệ.');
      }
      language = parseSiteLanguage(payload.language);
    }

    return this.assistantService.suggestRouteDestinations({
      selectedPlaceIds,
      excludePlaceIds,
      userLocation,
      profile,
      theme,
      maxRadiusKm,
      note,
      limit,
      language,
    });
  }

  @Get('history')
  @UseGuards(UserSessionGuard)
  getHistory(@Req() request: UserAuthenticatedRequest) {
    return this.assistantService.getConversationHistory(
      request.authenticatedUser!.id,
    );
  }

  @Delete('history')
  async clearHistory(@Req() request: Request) {
    const authenticatedUser =
      await this.userAuthService.getUserForRequest(request);
    if (authenticatedUser?.id) {
      await this.assistantService.clearConversationHistory(
        authenticatedUser.id,
      );
    }
    return { ok: true, cleared: true };
  }

  @Post('chat')
  async ask(
    @Body() body: unknown,
    @Req() request: Request,
  ) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Nội dung câu hỏi không hợp lệ.');
    }

    if (!('question' in body) || typeof body.question !== 'string') {
      throw new BadRequestException('Vui lòng nhập câu hỏi.');
    }

    const question = body.question.trim();
    if (!question || question.length > 500) {
      throw new BadRequestException(
        'Câu hỏi phải có từ 1 đến 500 ký tự.',
      );
    }

    let length: AssistantLength = 'standard';
    if ('length' in body) {
      if (
        body.length !== 'short' &&
        body.length !== 'standard' &&
        body.length !== 'detailed'
      ) {
        throw new BadRequestException('Độ dài câu trả lời không hợp lệ.');
      }
      length = body.length;
    }

    let language: SiteLanguage = 'vi';
    if ('language' in body) {
      if (typeof body.language !== 'string') {
        throw new BadRequestException('Ngôn ngữ không hợp lệ.');
      }
      language = parseSiteLanguage(body.language);
    }

    const authenticatedUser =
      await this.userAuthService.getUserForRequest(request);
    const userId = authenticatedUser?.id;

    const reply = await this.assistantService.answer(
      question,
      length,
      language,
      userId,
    );
    if (userId) {
      await this.assistantService.saveConversationMessage(
        userId,
        'user',
        question,
        language,
      );
      await this.assistantService.saveConversationMessage(
        userId,
        'assistant',
        reply.answer,
        language,
        reply.sources,
        reply.itineraryPlans,
        reply.itineraryDraftStatus,
        question,
      );
    }
    return reply;
  }

  @Post('speech')
  synthesizeSpeech(@Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Nội dung đọc không hợp lệ.');
    }
    if (!('text' in body) || typeof body.text !== 'string') {
      throw new BadRequestException('Vui lòng cung cấp nội dung cần đọc.');
    }
    const text = body.text.trim();
    if (!text || text.length > 5000) {
      throw new BadRequestException(
        'Nội dung đọc phải có từ 1 đến 5000 ký tự.',
      );
    }

    let language: SiteLanguage = 'vi';
    if ('language' in body) {
      if (typeof body.language !== 'string') {
        throw new BadRequestException('Ngôn ngữ không hợp lệ.');
      }
      language = parseSiteLanguage(body.language);
    }
    let speechRate = 1;
    if ('speechRate' in body) {
      if (
        typeof body.speechRate !== 'number' ||
        !Number.isFinite(body.speechRate) ||
        body.speechRate < 0.5 ||
        body.speechRate > 5
      ) {
        throw new BadRequestException('Tốc độ đọc không hợp lệ.');
      }
      speechRate = body.speechRate;
    }
    return this.assistantService.synthesizeSpeech(
      text,
      language,
      speechRate,
    );
  }
}
