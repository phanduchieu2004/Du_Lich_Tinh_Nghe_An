import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  Optional,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  AdminAuthService,
  type AdminStatisticsInteractionFilter,
} from './quan-tri-xac-thuc-dich-vu.js';
import { AdminSessionGuard } from './quan-tri-bo-dieu-khien.js';
import { AreaManagerService } from './khu-vuc-quan-ly-dich-vu.js';
import { AreaManagerContentProposalService } from './khu-vuc-quan-ly-noi-dung-de-xuat-dich-vu.js';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { parseSiteLanguage } from '../ngon-ngu/ngon-ngu-dich-vu.js';

const AREA_MANAGER_COOKIE = 'area_manager_session';
const ADMIN_COOKIE = AdminAuthService.cookieName;
const USER_COOKIE = UserAuthService.cookieName;

@Injectable()
export class AreaManagerSessionGuard implements CanActivate {
  constructor(private readonly areaManagerService: AreaManagerService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    await this.areaManagerService.requireManager(request);
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(request.method) &&
      request.headers['x-area-manager-request'] !== '1'
    ) {
      throw new ForbiddenException('Yêu cầu quản lý khu vực không hợp lệ.');
    }
    return true;
  }
}

@Controller()
export class AreaManagerPageController {
  constructor(
    private readonly areaManagerService: AreaManagerService,
    private readonly adminAuthService: AdminAuthService,
  ) {}

  @Get('khu-vuc/dang-nhap')
  loginPage(@Res() response: Response): void {
    response.render('khu-vuc-quan-ly-dang-nhap');
  }

  @Get('khu-vuc')
  async dashboard(
    @Req() request: Request,
    @Res() response: Response,
    @Query('lang') languageValue?: string,
  ): Promise<void> {
    const manager = await this.areaManagerService.getManagerForRequest(
      request,
      parseSiteLanguage(languageValue),
    );
    if (!manager) {
      response.redirect('/khu-vuc/dang-nhap');
      return;
    }
    response.render('khu-vuc-quan-ly-bang-dieu-khien', {
      managerEmail: manager.email,
      regionName: manager.regionName,
      managerRegionId: manager.regionId,
      managerPosition: manager.position,
      managerPermissions: manager.permissions,
      managerCanManageSubordinates: manager.position === 'region_manager',
      managerCanManageAreas: manager.permissions.includes('areas'),
      managerCanManagePlaces: manager.permissions.some((permission) =>
        [
          'places',
          'content',
          'artifacts',
          'amenities',
          'figures',
          'media',
        ].includes(permission),
      ),
    });
  }

  @Get('khu-vuc/thong-ke')
  async statisticsPage(
    @Req() request: Request,
    @Res() response: Response,
    @Query('lang') languageValue?: string,
  ): Promise<void> {
    const manager = await this.areaManagerService.getManagerForRequest(
      request,
      parseSiteLanguage(languageValue),
    );
    if (!manager) {
      response.redirect('/khu-vuc/dang-nhap');
      return;
    }
    response.render('quan-tri-thong-ke', {
      navigationVariant: 'area-manager',
      navigationActive: '/khu-vuc/thong-ke',
      statisticsApiBase: '/api/area-manager',
      statisticsLoginPath: '/khu-vuc/dang-nhap',
      statisticsScope: 'area-manager',
      canExportStatistics: false,
      managerCanManageAreas: manager.permissions.includes('areas'),
      managerCanManagePlaces: manager.permissions.some((permission) =>
        [
          'places',
          'content',
          'artifacts',
          'amenities',
          'figures',
          'media',
        ].includes(permission),
      ),
      managerCanManageSubordinates: manager.position === 'region_manager',
    });
  }

  @Get('admin/area-managers')
  async accountManagement(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const admin = await this.adminAuthService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    response.render('khu-vuc-quan-ly-tai-khoan', { adminEmail: admin.email });
  }
}

@Controller('api/admin/area-managers')
@UseGuards(AdminSessionGuard)
export class AdminAreaManagerController {
  constructor(private readonly areaManagerService: AreaManagerService) {}

  @Get()
  list(@Query('page') page = '1') {
    return this.areaManagerService.listManagers(page);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.areaManagerService.createManager(body);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    const parsedId = Number(id);
    if (!Number.isSafeInteger(parsedId) || parsedId < 1) {
      throw new BadRequestException('Mã tài khoản không hợp lệ.');
    }
    return this.areaManagerService.deactivateManager(parsedId);
  }

  @Patch(':id/display-name')
  updateDisplayName(
    @Param('id') id: string,
    @Body('displayName') displayName: unknown,
  ) {
    const parsedId = Number(id);
    if (!Number.isSafeInteger(parsedId) || parsedId < 1) {
      throw new BadRequestException('Mã tài khoản không hợp lệ.');
    }
    return this.areaManagerService.updateManagerDisplayName(
      parsedId,
      displayName,
    );
  }
}

@Controller('api/area-manager')
export class AreaManagerAuthController {
  constructor(
    private readonly areaManagerService: AreaManagerService,
    private readonly areaManagerGuard: AreaManagerSessionGuard,
  ) {}

  @Post('login')
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new BadRequestException('Dữ liệu đăng nhập không hợp lệ.');
    }
    const input = body as Record<string, unknown>;
    const result = await this.areaManagerService.login(
      input.email,
      input.password,
    );
    if (!result) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }
    for (const cookieName of [ADMIN_COOKIE, USER_COOKIE]) {
      response.clearCookie(cookieName, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
      });
    }
    response.cookie(AREA_MANAGER_COOKIE, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 8 * 60 * 60 * 1000,
    });
    return { ok: true };
  }

  @Get('session')
  async session(@Req() request: Request) {
    const manager = await this.areaManagerService.getManagerForRequest(request);
    if (!manager) throw new UnauthorizedException();
    return manager;
  }

  @Post('logout')
  @UseGuards(AreaManagerSessionGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    await this.areaManagerService.logout(request);
    response.clearCookie(AREA_MANAGER_COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
    return { ok: true };
  }
}

@Controller('api/area-manager')
@UseGuards(AreaManagerSessionGuard)
export class AreaManagerManagementController {
  constructor(
    private readonly areaManagerService: AreaManagerService,
    private readonly adminAuthService: AdminAuthService,
    private readonly contentProposalService: AreaManagerContentProposalService,
    @Optional() private readonly placeEditor?: AdminPlaceEditorService,
  ) {}

  @Get('areas')
  listAreas(@Req() request: Request, @Query('lang') languageValue?: string) {
    return this.areaManagerService.listAreas(
      request,
      parseSiteLanguage(languageValue),
    );
  }

  @Get('proposals')
  listProposalHistory(
    @Req() request: Request,
    @Query('lang') languageValue?: string,
  ) {
    return this.contentProposalService.listHistoryForManager(
      request,
      parseSiteLanguage(languageValue),
    );
  }

  @Get('statistics')
  async getStatistics(
    @Req() request: Request,
    @Query('period') period = 'month',
  ) {
    const manager = await this.areaManagerService.requireManager(request);
    return this.adminAuthService.getStatistics(period, manager.regionId);
  }

  @Get('statistics/interactions')
  async getStatisticsInteractions(
    @Req() request: Request,
    @Query('period') period = 'month',
    @Query('type') type = 'like',
    @Query('page') page = '1',
    @Query('scope') scope?: string,
    @Query('targetId') targetId?: string,
    @Query('includeDescendants') includeDescendants?: string,
  ) {
    const manager = await this.areaManagerService.requireManager(request);
    const filter: AdminStatisticsInteractionFilter = {};
    if (scope !== undefined) filter.scope = scope;
    if (targetId !== undefined) filter.targetId = targetId;
    if (includeDescendants !== undefined) {
      filter.includeDescendants = includeDescendants;
    }
    return this.adminAuthService.getStatisticsInteractions(
      period,
      type,
      Number(page),
      filter,
      manager.regionId,
    );
  }

  @Get('accounts')
  listAccounts(@Req() request: Request, @Query('page') page = '1') {
    return this.areaManagerService.listSubordinates(request, page);
  }

  @Post('accounts')
  createAccount(@Req() request: Request, @Body() body: unknown) {
    return this.areaManagerService.createSubordinate(request, body);
  }

  @Delete('accounts/:id')
  deactivateAccount(@Req() request: Request, @Param('id') id: string) {
    return this.areaManagerService.deactivateSubordinate(
      request,
      this.parseId(id),
    );
  }

  @Get('places')
  listPlaces(
    @Req() request: Request,
    @Query('q') search = '',
    @Query('page') page = '1',
    @Query('areaId') areaId?: string,
    @Query('lang') languageValue?: string,
  ) {
    return this.areaManagerService.listPlaces(
      request,
      search,
      page,
      areaId,
      parseSiteLanguage(languageValue),
    );
  }

  @Get('places/:id/editor')
  getPlaceEditor(@Req() request: Request, @Param('id') id: string) {
    return this.contentProposalService.getManagerEditor(
      request,
      this.parseId(id),
    );
  }

  @Get('places/:id/proposals')
  listPlaceProposals(@Req() request: Request, @Param('id') id: string) {
    return this.contentProposalService.listForManager(
      request,
      this.parseId(id),
    );
  }

  @Post('places/:id/proposals')
  submitPlaceProposal(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.contentProposalService.submit(request, this.parseId(id), body);
  }

  @Post('places/:id/amenities')
  async createPlaceAmenity(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const placeId = this.parseId(id);
    await this.areaManagerService.requirePlaceAccess(request, placeId);
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý tiện ích chưa sẵn sàng.');
    }
    return this.placeEditor.createAmenity(placeId, body);
  }

  @Patch('places/:id/amenities/:code')
  async updatePlaceAmenity(
    @Req() request: Request,
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    const placeId = this.parseId(id);
    await this.areaManagerService.requirePlaceAccess(request, placeId);
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý tiện ích chưa sẵn sàng.');
    }
    return this.placeEditor.updateAmenity(placeId, code, body);
  }

  @Delete('places/:id/amenities/:code')
  async deletePlaceAmenity(
    @Req() request: Request,
    @Param('id') id: string,
    @Param('code') code: string,
  ) {
    const placeId = this.parseId(id);
    await this.areaManagerService.requirePlaceAccess(request, placeId);
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý tiện ích chưa sẵn sàng.');
    }
    return this.placeEditor.deleteAmenity(placeId, code);
  }

  @Post('places/:id/artifacts')
  async createPlaceArtifact(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const placeId = this.parseId(id);
    await this.areaManagerService.requirePlaceAccess(request, placeId);
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý hiện vật chưa sẵn sàng.');
    }
    return this.placeEditor.createArtifact(placeId, body);
  }

  @Patch('places/:id/artifacts/:code')
  async updatePlaceArtifact(
    @Req() request: Request,
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    const placeId = this.parseId(id);
    await this.areaManagerService.requirePlaceAccess(request, placeId);
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý hiện vật chưa sẵn sàng.');
    }
    return this.placeEditor.updateArtifact(placeId, code, body);
  }

  @Delete('places/:id/artifacts/:code')
  async deletePlaceArtifact(
    @Req() request: Request,
    @Param('id') id: string,
    @Param('code') code: string,
  ) {
    const placeId = this.parseId(id);
    await this.areaManagerService.requirePlaceAccess(request, placeId);
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý hiện vật chưa sẵn sàng.');
    }
    return this.placeEditor.deleteArtifact(placeId, code);
  }

  @Post('places/:id/figures')
  async createPlaceFigure(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const placeId = this.parseId(id);
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    if (!manager.permissions.includes('figures')) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền quản lý danh nhân.',
      );
    }
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý danh nhân chưa sẵn sàng.');
    }
    return this.placeEditor.createFigure(placeId, body);
  }

  @Patch('places/:id/figures/:code')
  async updatePlaceFigure(
    @Req() request: Request,
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    const placeId = this.parseId(id);
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    if (!manager.permissions.includes('figures')) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền quản lý danh nhân.',
      );
    }
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý danh nhân chưa sẵn sàng.');
    }
    return this.placeEditor.updateFigure(placeId, code, body);
  }

  @Delete('places/:id/figures/:code')
  async deletePlaceFigure(
    @Req() request: Request,
    @Param('id') id: string,
    @Param('code') code: string,
  ) {
    const placeId = this.parseId(id);
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    if (!manager.permissions.includes('figures')) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền quản lý danh nhân.',
      );
    }
    if (!this.placeEditor) {
      throw new BadRequestException('Dịch vụ quản lý danh nhân chưa sẵn sàng.');
    }
    return this.placeEditor.deleteFigure(placeId, code);
  }

  private parseId(value: string): number {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã bản ghi không hợp lệ.');
    }
    return id;
  }
}

@Controller('api/admin/area-manager-content-proposals')
@UseGuards(AdminSessionGuard)
export class AdminAreaManagerContentProposalController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly contentProposalService: AreaManagerContentProposalService,
  ) {}

  @Get()
  list(
    @Query('status') status = 'pending',
    @Query('managerId') managerId?: string,
  ) {
    return this.contentProposalService.listForAdmin(status, managerId);
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    return this.contentProposalService.getForAdmin(id);
  }

  @Post(':id/approve-selected')
  async approveSelected(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const admin = await this.adminAuthService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException('Vui lòng đăng nhập admin.');
    const selections =
      typeof body === 'object' && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).selections
        : undefined;
    return this.contentProposalService.approveSelected(
      id,
      admin.email,
      selections,
    );
  }

  @Post(':id/approve')
  async approve(@Req() request: Request, @Param('id') id: string) {
    const admin = await this.adminAuthService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException('Vui lòng đăng nhập admin.');
    return this.contentProposalService.approve(id, admin.email);
  }

  @Post(':id/restore-selected')
  async restoreSelected(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const admin = await this.adminAuthService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException('Vui lòng đăng nhập admin.');
    const selections =
      typeof body === 'object' && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).selections
        : undefined;
    return this.contentProposalService.restoreSelected(id, selections);
  }

  @Post(':id/reject')
  async reject(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const admin = await this.adminAuthService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException('Vui lòng đăng nhập admin.');
    const note =
      typeof body === 'object' && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).note
        : undefined;
    return this.contentProposalService.reject(id, admin.email, note);
  }
}

@Controller('admin/area-manager-content-proposals')
@UseGuards(AdminSessionGuard)
export class AdminAreaManagerContentProposalPageController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Get(':id')
  async detailPage(
    @Req() request: Request,
    @Param('id') id: string,
    @Res() response: Response,
  ): Promise<void> {
    const admin = await this.adminAuthService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    if (!/^[1-9]\d*$/u.test(id)) {
      throw new BadRequestException('Mã đề xuất không hợp lệ.');
    }
    response.render('quan-tri-khu-vuc-quan-ly-de-xuat-chi-tiet', {
      proposalId: id,
      navigationVariant: 'admin',
      adminEmail: admin.email,
    });
  }
}
