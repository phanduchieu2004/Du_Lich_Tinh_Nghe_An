import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';

type Vr360Api = {
  buildVr360CatalogPayload(root: string): Promise<Record<string, unknown>>;
  getTourPayload(root: string, tour: string): Promise<Record<string, any>>;
  fetchVr3dAsset(tour: string, path: string): Promise<{ buf: Buffer; contentType: string }>;
  saveUploadedPanoImage(root: string, name: string, buffer: Buffer): Record<string, unknown>;
  addCustomSceneOrHotspot(root: string, body: Record<string, unknown>): Promise<Record<string, unknown>>;
  updateVr360Item(root: string, body: Record<string, unknown>): Promise<Record<string, unknown>>;
  deleteCustomVr360Item(root: string, input: Record<string, unknown>): Promise<Record<string, unknown>>;
  normalizeTargetType(value: string | null): string | null;
  resolveForSourceWeb(root: string, baseUrl: string, query: Record<string, string | null>): Promise<Record<string, unknown> | null>;
  resolveTourByIdentifier(root: string, identifier: string, type?: string): Promise<Record<string, any> | null>;
  formatPublicTourSummary(baseUrl: string, tour: Record<string, any>, lang?: string): Record<string, any>;
  formatPublicTourDetail(baseUrl: string, data: Record<string, any>, info: Record<string, any> | null, lang?: string, overrideDefaultScene?: string | null): Record<string, any>;
  filterPublicTourDetailForTarget(data: Record<string, any>, targetType: string, targetId: string, targetTitle?: string): Record<string, any>;
  buildPlaceVr360Package(root: string, baseUrl: string, uid: string, query: Record<string, string | null>): Promise<Record<string, unknown> | null>;
  exportCustomExtensionsBundle(root: string, baseUrl: string): Record<string, unknown>;
  importCustomExtensionsBundle(root: string, bundle: unknown): Promise<Record<string, unknown>>;
  generateMissingPlacesSeedSql(root: string): Promise<string>;
  buildVr360OpenApiSpec(baseUrl: string): Record<string, unknown>;
};

const require = createRequire(import.meta.url);
const vr360 = require('../../vr360-api/lib/vr360-dich-vu.cjs') as Vr360Api;
const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dataRoot = join(projectRoot, 'vr360-api');

@Controller()
export class Vr360ApiController {
  constructor(private readonly adminAuth: AdminAuthService) {}

  @Get('api/vr360-catalog')
  async catalog() {
    return { ok: true, ...(await vr360.buildVr360CatalogPayload(dataRoot)) };
  }

  @Get('api/vr360-tour')
  async legacyTour(@Query('tour') tour = '') {
    try {
      return { ok: true, data: await vr360.getTourPayload(dataRoot, tour) };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Get(['api/vr360-asset', 'api/v1/vr360/assets'])
  async asset(
    @Res() response: Response,
    @Query('tour') tour = '',
    @Query('path') assetPath = '',
  ): Promise<void> {
    try {
      const asset = await vr360.fetchVr3dAsset(tour, assetPath);
      response.setHeader('Content-Type', asset.contentType);
      response.setHeader('Content-Length', asset.buf.length);
      response.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      response.status(200).end(asset.buf);
    } catch (error) {
      response.status(Number((error as { statusCode?: number })?.statusCode) || 404)
        .type('text/plain').send(this.errorMessage(error));
    }
  }

  @Post(['api/vr360-custom/upload', 'api/v1/vr360/scenes/upload'])
  async legacyUpload(@Req() request: Request, @Query('name') name = '') {
    await this.requireAdmin(request);
    const buffer = Buffer.isBuffer(request.body)
      ? request.body
      : request.body instanceof Uint8Array
        ? Buffer.from(request.body)
        : Buffer.alloc(0);
    try {
      return { ok: true, ...vr360.saveUploadedPanoImage(dataRoot, name || 'pano360.jpg', buffer) };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Post('api/vr360-custom/scene')
  async legacyAddScene(@Req() request: Request, @Body() body: Record<string, unknown>) {
    await this.requireAdmin(request);
    try {
      return { ok: true, ...(await vr360.addCustomSceneOrHotspot(dataRoot, body)) };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Put('api/vr360-custom/item')
  async legacyPutItem(@Req() request: Request, @Body() body: Record<string, unknown>) {
    await this.requireAdmin(request);
    try {
      return { ok: true, ...(await vr360.updateVr360Item(dataRoot, body)) };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Patch('api/vr360-custom/item')
  async legacyPatchItem(@Req() request: Request, @Body() body: Record<string, unknown>) {
    return this.legacyPutItem(request, body);
  }

  @Delete('api/vr360-custom/item')
  async legacyDeleteItem(
    @Req() request: Request,
    @Query('tourKey') tourKey = '',
    @Query('sceneName') sceneName = '',
    @Query('hotspotId') hotspotId = '',
    @Query('restoreDefaults') restoreDefaults = '',
  ) {
    await this.requireAdmin(request);
    try {
      return {
        ok: true,
        ...(await vr360.deleteCustomVr360Item(dataRoot, {
          tourKey,
          sceneName,
          hotspotId,
          restoreDefaults,
        })),
      };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Get('api/v1/vr360/auth-status')
  async authStatus(@Req() request: Request) {
    const admin = await this.adminAuth.getAdminForRequest(request);
    return {
      ok: true,
      authenticated: Boolean(admin),
      isAdmin: Boolean(admin),
      admin,
      requireAdminForWrite: true,
      canEditStudio: Boolean(admin),
    };
  }

  @Get('api/v1/vr360/manifest')
  integrationManifest(@Req() request: Request) {
    const forwardedHost = request.get('x-forwarded-host')?.split(',')[0]?.trim();
    const host = forwardedHost || request.get('host') || 'localhost:3000';
    const forwardedProtocol = request.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const protocol = forwardedProtocol || request.protocol || 'http';
    const baseUrl = `${protocol}://${host}`;
    return {
      ok: true,
      version: '1.0',
      baseUrl,
      pageUrl: `${baseUrl}/vr360`,
      embedUrl: `${baseUrl}/vr360-nhung.html`,
      sdkUrl: `${baseUrl}/vr360-assets/js/vr360-sdk.js`,
      docsUrl: `${baseUrl}/vr360-tich-hop.html`,
      endpoints: {
        tours: '/api/v1/vr360/tours',
        resolve: '/api/v1/vr360/resolve',
        tourDetail: '/api/v1/vr360/tours/{idOrKey}',
        place: '/api/v1/vr360/places/{uid}',
        assets: '/api/v1/vr360/assets',
        authStatus: '/api/v1/vr360/auth-status',
        addSceneOrHotspot: '/api/v1/vr360/scenes',
        deleteSceneOrHotspot: '/api/v1/vr360/scenes',
      },
      permissions: { publicRead: true, writesRequireAdmin: true },
    };
  }

  @Get('api/v1/vr360/resolve')
  async resolve(
    @Query() query: Record<string, string | undefined>,
  ) {
    try {
      const result = await vr360.resolveForSourceWeb(dataRoot, '', {
        targetType: query.targetType ?? null,
        targetId: query.targetId ?? null,
        targetTitle: query.targetTitle ?? null,
        maThucThe: query.maThucThe ?? query.code ?? null,
        csdlUid: query.csdlUid ?? query.uid ?? null,
        id: query.id ?? null,
        tour: query.tour ?? null,
        scene: query.scene ?? null,
        lang: query.lang ?? null,
        summaryOnly: query.summaryOnly ?? null,
      });
      if (!result) throw new BadRequestException('Không tìm thấy tour VR360 phù hợp.');
      return { ok: true, data: result };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Get('api/v1/vr360/tours')
  async tours(@Query() query: Record<string, string | undefined>) {
    try {
      const catalog = await vr360.buildVr360CatalogPayload(dataRoot) as { tours?: Record<string, any>[]; dataSource?: string };
      const lang = query.lang || 'vi';
      let tours = (catalog.tours || []).map((tour) => vr360.formatPublicTourSummary('', tour, lang));
      const targetType = vr360.normalizeTargetType(query.targetType ?? null);
      const targetId = query.targetId?.trim();
      const search = (query.q || query.targetTitle || '').trim().toLocaleLowerCase();
      const uid = (query.csdlUid || '').trim().toLocaleLowerCase();
      if (targetType && targetId) {
        tours = tours.filter((tour) => tour.targetLinks?.some((link: Record<string, unknown>) =>
          link.targetType === targetType && String(link.targetId) === targetId));
      }
      if (search) {
        tours = tours.filter((tour) => JSON.stringify([tour.title, tour.i18n, tour.id, tour.tourKey, tour.targetLinks])
          .toLocaleLowerCase().includes(search));
      }
      if (uid) tours = tours.filter((tour) => tour.csdlUids?.some((item: string) => item.toLocaleLowerCase() === uid));
      return { ok: true, dataSource: catalog.dataSource, count: tours.length, embedBaseUrl: '/vr360-nhung.html', sdkUrl: '/vr360-assets/js/vr360-sdk.js', tours };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Get('api/v1/vr360/tours/detail')
  async tourDetailByKey(@Query('tour') tour = '', @Query('lang') lang = 'vi') {
    return this.tourDetail(tour, '', '', '', lang);
  }

  @Get('api/v1/vr360/tours/:idOrKey')
  async tourDetail(
    @Param('idOrKey') idOrKey = '',
    @Query('targetType') targetType = '',
    @Query('targetId') targetId = '',
    @Query('targetTitle') targetTitle = '',
    @Query('lang') lang = 'vi',
  ) {
    try {
      const resolved = await vr360.resolveTourByIdentifier(dataRoot, idOrKey, targetType);
      if (!resolved) throw new BadRequestException('Không tìm thấy tour VR360.');
      const data = await vr360.getTourPayload(dataRoot, resolved.tourKey);
      const formatted = vr360.formatPublicTourDetail(
        '',
        data,
        resolved.tourInfo,
        lang,
        resolved.matchedLink?.defaultScene || null,
      );
      return {
        ok: true,
        data: targetId || targetTitle
          ? vr360.filterPublicTourDetailForTarget(
              formatted,
              targetType,
              targetId,
              targetTitle,
            )
          : formatted,
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Get('api/v1/vr360/places/:uid')
  async place(@Param('uid') uid: string, @Query() query: Record<string, string | undefined>) {
    const result = await vr360.buildPlaceVr360Package(dataRoot, '', uid, {
      targetType: query.targetType ?? null,
      lang: query.lang ?? null,
      lat: query.lat ?? null,
      lng: query.lng ?? null,
      name: query.name ?? null,
    });
    if (!result) throw new BadRequestException('Không tìm thấy địa điểm VR360.');
    return { ok: true, data: result };
  }

  @Post('api/v1/vr360/scenes')
  async addScene(@Req() request: Request, @Body() body: Record<string, unknown>) {
    await this.requireAdmin(request);
    try {
      return { ok: true, ...(await vr360.addCustomSceneOrHotspot(dataRoot, body)) };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Put('api/v1/vr360/scenes')
  async updateSceneOrHotspot(@Req() request: Request, @Body() body: Record<string, unknown>) {
    await this.requireAdmin(request);
    try {
      return { ok: true, ...(await vr360.updateVr360Item(dataRoot, body)) };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  @Patch('api/v1/vr360/scenes')
  async patchSceneOrHotspot(@Req() request: Request, @Body() body: Record<string, unknown>) {
    return this.updateSceneOrHotspot(request, body);
  }

  @Delete('api/v1/vr360/scenes')
  async deleteScene(
    @Req() request: Request,
    @Query('tourKey') tourKey = '',
    @Query('sceneName') sceneName = '',
    @Query('hotspotId') hotspotId = '',
    @Query('restoreDefaults') restoreDefaults = '',
  ) {
    await this.requireAdmin(request);
    try {
      return {
        ok: true,
        ...(await vr360.deleteCustomVr360Item(dataRoot, {
          tourKey,
          sceneName,
          hotspotId,
          restoreDefaults,
        })),
      };
    } catch (error) {
      throw new BadRequestException(this.errorMessage(error));
    }
  }

  private async requireAdmin(request: Request): Promise<void> {
    if (!(await this.adminAuth.getAdminForRequest(request))) {
      throw new ForbiddenException('Cần đăng nhập quản trị để chỉnh sửa tour VR360.');
    }
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Lỗi API VR360.';
  }
}
