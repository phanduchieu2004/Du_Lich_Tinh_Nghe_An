import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  UserSessionGuard,
  type UserAuthenticatedRequest,
} from '../user-auth/nguoi-dung-xac-thuc-bo-dieu-khien.js';
import {
  UserTravelHistoryService,
  type TravelPhotoFile,
  type TravelVisitInput,
} from './nguoi-dung-travel-lich-su-dich-vu.js';
import {
  MAX_TRAVEL_PHOTO_BYTES,
  TRAVEL_PHOTO_MIME_TYPES,
} from './nguoi-dung-travel-lich-su-kieu.js';

const ALLOWED_PHOTO_TYPES = new Set<string>(TRAVEL_PHOTO_MIME_TYPES);

@Controller('api/user/travel-history')
@UseGuards(UserSessionGuard)
export class UserTravelHistoryApiController {
  constructor(
    private readonly travelHistoryService: UserTravelHistoryService,
  ) {}

  @Get('visited')
  @Header('Cache-Control', 'private, no-store')
  async getVisited(@Req() request: UserAuthenticatedRequest) {
    return {
      visited: await this.travelHistoryService.getVisitedDestinations(
        this.requireUserId(request),
      ),
    };
  }

  @Get()
  @Header('Cache-Control', 'private, no-store')
  async getHistory(@Req() request: UserAuthenticatedRequest) {
    return {
      visits: await this.travelHistoryService.getHistory(
        this.requireUserId(request),
      ),
    };
  }

  @Post()
  async markVisited(
    @Req() request: UserAuthenticatedRequest,
    @Body() body: unknown,
  ) {
    const destination = this.readVisitInput(body);
    const result = await this.travelHistoryService.markVisited(
      this.requireUserId(request),
      destination,
    );
    return {
      ok: true,
      created: result.created,
      visit: this.formatVisit(result.visit),
    };
  }

  @Post(':visitId/photos')
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: { files: 1, fileSize: MAX_TRAVEL_PHOTO_BYTES },
      fileFilter: (_request, file, callback) => {
        if (!ALLOWED_PHOTO_TYPES.has(file.mimetype.toLowerCase())) {
          callback(
            new BadRequestException('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async addPhoto(
    @Req() request: UserAuthenticatedRequest,
    @Param('visitId') visitIdInput: string,
    @UploadedFile() file: TravelPhotoFile | undefined,
  ) {
    const visitId = this.readRecordId(visitIdInput, 'Lịch sử tham quan');
    if (!file) {
      throw new BadRequestException('Vui lòng chọn một ảnh hợp lệ.');
    }
    return {
      photo: await this.travelHistoryService.addPhoto(
        this.requireUserId(request),
        visitId,
        file,
      ),
    };
  }

  @Get(':visitId/photos/:photoId')
  async getPhoto(
    @Req() request: UserAuthenticatedRequest,
    @Param('visitId') visitIdInput: string,
    @Param('photoId') photoIdInput: string,
    @Res() response: Response,
  ): Promise<void> {
    const visitId = this.readRecordId(visitIdInput, 'Lịch sử tham quan');
    const photoId = this.readRecordId(photoIdInput, 'Ảnh');
    const photo = await this.travelHistoryService.readPhoto(
      this.requireUserId(request),
      visitId,
      photoId,
    );
    response
      .type(photo.mimeType)
      .set('Cache-Control', 'private, no-store')
      .set('X-Content-Type-Options', 'nosniff')
      .send(photo.data);
  }

  private readVisitInput(input: unknown): TravelVisitInput {
    const value = this.readObject(input);
    const source = typeof value.source === 'string' ? value.source.trim() : '';
    const id = typeof value.id === 'string' ? value.id.trim() : '';
    const name = typeof value.name === 'string' ? value.name.trim() : '';
    const latitude = value.latitude ?? null;
    const longitude = value.longitude ?? null;
    if (
      !/^[a-z][a-z0-9-]{0,49}$/u.test(source) ||
      !id ||
      id.length > 200 ||
      id.split('').some((character) => character.charCodeAt(0) <= 0x1f) ||
      !name ||
      name.length > 200 ||
      name.split('').some((character) => character.charCodeAt(0) <= 0x1f)
    ) {
      throw new BadRequestException('Thông tin điểm tham quan không hợp lệ.');
    }
    if (
      (latitude === null) !== (longitude === null) ||
      (latitude !== null &&
        (typeof latitude !== 'number' ||
          !Number.isFinite(latitude) ||
          latitude < -90 ||
          latitude > 90)) ||
      (longitude !== null &&
        (typeof longitude !== 'number' ||
          !Number.isFinite(longitude) ||
          longitude < -180 ||
          longitude > 180))
    ) {
      throw new BadRequestException('Tọa độ điểm tham quan không hợp lệ.');
    }
    return {
      source,
      id,
      name,
      latitude,
      longitude,
    };
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu điểm tham quan không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }

  private readRecordId(input: string, label: string): string {
    if (
      !/^[1-9]\d{0,15}$/u.test(input) ||
      !Number.isSafeInteger(Number(input))
    ) {
      throw new BadRequestException(
        `Mã ${label.toLocaleLowerCase('vi')} không hợp lệ.`,
      );
    }
    return input;
  }

  private requireUserId(request: UserAuthenticatedRequest): string {
    const userId = request.authenticatedUser?.id;
    if (!userId) {
      throw new UnauthorizedException(
        'Vui lòng đăng nhập để sử dụng chức năng này.',
      );
    }
    return userId;
  }

  private formatVisit(visit: {
    visit_id: string;
    destination_source: string;
    destination_id: string;
    destination_name: string;
    latitude: number | string | null;
    longitude: number | string | null;
    visit_order: number | string;
    visited_at: Date | string;
  }) {
    return {
      id: visit.visit_id,
      source: visit.destination_source,
      destinationId: visit.destination_id,
      destinationName: visit.destination_name,
      latitude: visit.latitude === null ? null : Number(visit.latitude),
      longitude: visit.longitude === null ? null : Number(visit.longitude),
      visitOrder: Number(visit.visit_order),
      visitedAt: new Date(visit.visited_at).toISOString(),
    };
  }
}

@Controller()
export class UserTravelHistoryPageController {
  @Get('lich-su-tham-quan')
  page(@Res() response: Response): void {
    response.redirect('/bat-dau-hanh-trinh?tab=history');
  }
}
