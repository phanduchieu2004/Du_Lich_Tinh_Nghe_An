import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import {
  UserSessionGuard,
  type UserAuthenticatedRequest,
} from '../user-auth/nguoi-dung-xac-thuc-bo-dieu-khien.js';
import {
  DestinationInteractionsService,
  type DestinationIdentity,
} from './diem-den-tuong-tac-dich-vu.js';

const DESTINATION_SOURCES = new Set([
  'database',
  'featured',
  'heritage',
  'tourism',
  'festivals',
  'cultural-events',
  'family-culture',
  'traditional-sports',
  'public-sports',
  'elite-sports',
  'industry',
  'tours',
  'travel-companies',
  'accommodation',
  'visit-events',
  'articles',
  'videos',
  'handbooks',
  'faqs',
]);

@Controller('api/destination-interactions')
export class DestinationInteractionsController {
  constructor(
    private readonly interactionsService: DestinationInteractionsService,
    private readonly userAuthService: UserAuthService,
  ) {}

  @Get()
  async getStats(
    @Req() request: Request,
    @Query('destinations') destinationsInput: string | undefined,
  ) {
    const destinations = this.readDestinations(destinationsInput);
    const user = await this.userAuthService.getUserForRequest(request);
    return {
      authenticated: Boolean(user),
      interactions: await this.interactionsService.getStats(
        destinations,
        user?.id ?? null,
      ),
    };
  }

  @Get('comments')
  async getComments(
    @Query('source') source: string | undefined,
    @Query('id') id: string | undefined,
  ) {
    return {
      comments: await this.interactionsService.getComments(
        this.readIdentity({ source, id }),
      ),
    };
  }

  @Put('like')
  @UseGuards(UserSessionGuard)
  async setLike(
    @Req() request: UserAuthenticatedRequest,
    @Body() body: unknown,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    await this.interactionsService.setLike(
      this.requireUserId(request),
      this.readIdentity(input),
      this.readBoolean(input.liked, 'Trạng thái thích không hợp lệ.'),
    );
    return { ok: true };
  }

  @Put('pin')
  @UseGuards(UserSessionGuard)
  async setPin(
    @Req() request: UserAuthenticatedRequest,
    @Body() body: unknown,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    await this.interactionsService.setPin(
      this.requireUserId(request),
      this.readIdentity(input),
      this.readBoolean(input.pinned, 'Trạng thái ghim không hợp lệ.'),
    );
    return { ok: true };
  }

  @Put('rating')
  @UseGuards(UserSessionGuard)
  async setRating(
    @Req() request: UserAuthenticatedRequest,
    @Body() body: unknown,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    const rating = input.rating;
    if (
      typeof rating !== 'number' ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      throw new BadRequestException('Đánh giá phải là số nguyên từ 1 đến 5.');
    }
    await this.interactionsService.setRating(
      this.requireUserId(request),
      this.readIdentity(input),
      rating,
    );
    return { ok: true };
  }

  @Post('comments')
  @UseGuards(UserSessionGuard)
  async addComment(
    @Req() request: UserAuthenticatedRequest,
    @Body() body: unknown,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    await this.interactionsService.addComment(
      this.requireUserId(request),
      this.readIdentity(input),
      input.content,
      this.readParentCommentId(input.parentCommentId),
    );
    return { ok: true };
  }

  private readDestinations(input: string | undefined): DestinationIdentity[] {
    if (!input) return [];
    let value: unknown;
    try {
      value = JSON.parse(input);
    } catch {
      throw new BadRequestException('Danh sách điểm đến không hợp lệ.');
    }
    if (!Array.isArray(value) || value.length > 500) {
      throw new BadRequestException('Danh sách điểm đến không hợp lệ.');
    }
    return value.map((destination) => this.readIdentity(destination));
  }

  private readIdentity(input: unknown): DestinationIdentity {
    const value = this.readObject(input);
    const source = typeof value.source === 'string' ? value.source.trim() : '';
    const id = typeof value.id === 'string' ? value.id.trim() : '';
    if (
      !DESTINATION_SOURCES.has(source) ||
      id.length === 0 ||
      id.length > 200 ||
      id.split('').some((character) => character.charCodeAt(0) <= 0x1f)
    ) {
      throw new BadRequestException('Mã điểm đến không hợp lệ.');
    }
    return { source, id };
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu tương tác không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }

  private readBoolean(input: unknown, message: string): boolean {
    if (typeof input !== 'boolean') throw new BadRequestException(message);
    return input;
  }

  private readParentCommentId(input: unknown): string | null {
    if (input === undefined || input === null) return null;
    if (
      typeof input !== 'string' ||
      !/^[1-9]\d{0,18}$/u.test(input) ||
      (input.length === 19 && input > '9223372036854775807')
    ) {
      throw new BadRequestException('Mã bình luận cần phản hồi không hợp lệ.');
    }
    return input;
  }

  private requireUserId(request: UserAuthenticatedRequest): string {
    const userId = request.authenticatedUser?.id;
    if (!userId)
      throw new BadRequestException('Không xác định được tài khoản.');
    return userId;
  }
}
