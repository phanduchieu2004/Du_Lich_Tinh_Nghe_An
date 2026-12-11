import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Req,
  Res,
  Render,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AdminAuthService } from './admin/admin-auth.service.js';
import { AreaManagerService } from './admin/area-manager.service.js';
import { UserAuthService } from './user-auth/user-auth.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly userAuthService: UserAuthService,
    private readonly adminAuthService: AdminAuthService,
    private readonly areaManagerService: AreaManagerService,
  ) {}

  @Get('api/docs/openapi.json')
  getOpenApiSpec(): Record<string, unknown> {
    return JSON.parse(
      readFileSync(join(process.cwd(), 'docs', 'openapi.json'), 'utf8'),
    ) as Record<string, unknown>;
  }

  @Get('docs')
  @Render('api-docs')
  getApiDocs(): Record<string, never> {
    return {};
  }
  @Get()
  getPortal(@Req() request: Request, @Res() response: Response): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'trangchu');
  }

  @Get('ban-do')
  getMapPage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'index');
  }

  @Get('kham-pha')
  getExplorePage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'kham-pha', {
      festivalPage: request.query.section === 'events',
    });
  }

  @Get('bat-dau-hanh-trinh')
  getJourneyPage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(
      request,
      response,
      'bat-dau-hanh-trinh',
      { navigationActive: '/bat-dau-hanh-trinh' },
    );
  }

  @Get('le-hoi')
  getFestivalPage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'kham-pha', {
      festivalPage: true,
    });
  }

  @Get('mua-tham-quan')
  getBestTimePage(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'mua-tham-quan', {
      navigationActive: '/mua-tham-quan',
    });
  }

  @Get('mua-tham-quan/:id')
  getBestTimeDetailPage(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(
      request,
      response,
      'mua-tham-quan-chi-tiet',
      {
        placeId: id,
        navigationActive: '/mua-tham-quan',
      },
    );
  }

  @Get('vr360')
  getVr360(@Req() request: Request, @Res() response: Response): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'vr360');
  }

  @Get('vr360/integrated')
  getIntegratedVr360(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderForUserOrAdmin(request, response, 'vr360-integrated');
  }

  @Get('chi-tiet/:id')
  getDetailPage(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderDetailPage(id, request, response);
  }

  @Get('chuc-nang')
  getFunctionButtons(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    return this.renderFunctionButtons(request, response);
  }

  private async renderFunctionButtons(
    request: Request,
    response: Response,
  ): Promise<void> {
    const user = await this.userAuthService.getUserForRequest(request);
    const admin = user
      ? null
      : await this.adminAuthService.getAdminForRequest(request);
    const isAdmin = Boolean(admin);
    response.render('trang-chuc-nang', {
      isAdmin,
      navigationVariant: isAdmin ? 'admin' : 'public',
      buttonIds: isAdmin
        ? [
            'quan-ly-media',
            'quan-ly-cam-nang',
            'quan-ly-co-so-du-lieu',
            'vi-tri-cua-toi',
          ]
        : user
          ? ['vi-tri-cua-toi']
          : [],
    });
  }

  private async renderForUserOrAdmin(
    request: Request,
    response: Response,
    view: string,
    additionalContext: Record<string, unknown> = {},
  ): Promise<void> {
    const areaManager =
      await this.areaManagerService.getManagerForRequest(request);
    const admin = areaManager
      ? null
      : await this.adminAuthService.getAdminForRequest(request);
    const isAdmin = Boolean(admin);
    response.render(view, {
      isAdmin,
      isAreaManager: Boolean(areaManager),
      managerCanManageAreas: Boolean(
        areaManager?.permissions.includes('areas'),
      ),
      managerCanManagePlaces: Boolean(
        areaManager?.permissions.some((permission) =>
          ['places', 'content', 'artifacts', 'amenities', 'figures', 'media'].includes(
            permission,
          ),
        ),
      ),
      managerCanManageSubordinates:
        areaManager?.position === 'region_manager',
      navigationVariant: areaManager
        ? 'area-manager'
        : isAdmin
          ? 'admin'
          : 'public',
      ...additionalContext,
    });
  }

  private async renderDetailPage(
    id: string,
    request: Request,
    response: Response,
  ): Promise<void> {
    const areaManager =
      await this.areaManagerService.getManagerForRequest(request);
    const admin = areaManager
      ? null
      : await this.adminAuthService.getAdminForRequest(request);
    if (!admin && request.query.portal === 'admin') {
      response.redirect('/admin/login');
      return;
    }
    if (request.query.portal === 'area-manager') {
      if (!areaManager) {
        response.redirect('/khu-vuc/dang-nhap');
        return;
      }
      const placeId = Number(id);
      if (!Number.isSafeInteger(placeId) || placeId < 1) {
        throw new BadRequestException('Mã điểm đến không hợp lệ.');
      }
      await this.areaManagerService.requirePlaceAccess(request, placeId);
    }
    response.render('chi-tiet', {
      placeId: id,
      navigationVariant: areaManager
        ? 'area-manager'
        : admin
          ? 'admin'
          : 'public',
      isAreaManager: Boolean(areaManager),
      managerCanManageAreas: Boolean(
        areaManager?.permissions.includes('areas'),
      ),
      managerCanManagePlaces: Boolean(
        areaManager?.permissions.some((permission) =>
          ['places', 'content', 'artifacts', 'amenities', 'figures', 'media'].includes(
            permission,
          ),
        ),
      ),
      managerCanManageSubordinates:
        areaManager?.position === 'region_manager',
    });
  }
}
