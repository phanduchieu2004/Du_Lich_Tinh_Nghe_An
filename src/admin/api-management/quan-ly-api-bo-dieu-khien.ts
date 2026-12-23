import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdminSessionGuard } from '../quan-tri-bo-dieu-khien.js';
import {
  ApiManagementService,
  type ApiManagementStatus,
} from './quan-ly-api-dich-vu.js';

@Controller('api/admin/api-management')
@UseGuards(AdminSessionGuard)
export class ApiManagementController {
  constructor(private readonly apiManagement: ApiManagementService) {}

  @Get()
  getStatus(): ApiManagementStatus {
    return this.apiManagement.getStatus();
  }

  @Patch()
  async setApiEnabled(@Body() body: unknown): Promise<ApiManagementStatus> {
    const input = this.readObject(body);
    if (typeof input.id !== 'string' || typeof input.enabled !== 'boolean') {
      throw new BadRequestException('API và trạng thái bật/tắt không hợp lệ.');
    }
    await this.apiManagement.setApiEnabled(input.id, input.enabled);
    return this.apiManagement.getStatus();
  }

  @Post('docs/close')
  async closeDocsPage(): Promise<ApiManagementStatus> {
    await this.apiManagement.setDocsAccessClosed(true);
    return this.apiManagement.getStatus();
  }

  @Post('docs/open')
  async openDocsPage(): Promise<ApiManagementStatus> {
    await this.apiManagement.setDocsAccessClosed(false);
    return this.apiManagement.getStatus();
  }

  private readObject(value: unknown): Record<string, unknown> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException('Dữ liệu quản lý API không hợp lệ.');
    }
    return value as Record<string, unknown>;
  }
}
