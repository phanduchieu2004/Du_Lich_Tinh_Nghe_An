import {
  Controller,
  Get,
  NotFoundException,
  Req,
  Res,
} from '@nestjs/common';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';

@Controller('test')
export class TestController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Get()
  async showPage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    if (!(await this.adminAuthService.getAdminForRequest(request))) {
      response.redirect('/admin/login');
      return;
    }
    response.sendFile(
      join(dirname(fileURLToPath(import.meta.url)), 'chi-muc.html'),
    );
  }

  @Get('library')
  async showLibrary(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    if (!(await this.adminAuthService.getAdminForRequest(request))) {
      response.redirect('/admin/login');
      return;
    }
    response.sendFile(
      join(dirname(fileURLToPath(import.meta.url)), 'thu-vien.html'),
    );
  }
}
