import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Head,
  Injectable,
  Param,
  ForbiddenException,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { extname } from 'node:path';
import { diskStorage } from 'multer';
import { pipeline } from 'node:stream/promises';
import type { Request, Response } from 'express';
import { AdminSessionGuard } from '../admin/quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { AreaManagerSessionGuard } from '../admin/khu-vuc-quan-ly-bo-dieu-khien.js';
import { AreaManagerService } from '../admin/khu-vuc-quan-ly-dich-vu.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';
import {
  GoogleDriveStorageService,
  type DriveMediaFolder,
  type DriveMediaDownload,
} from './google-o-dia-luu-tru-dich-vu.js';
import { googleDriveFileId } from './google-o-dia-tep-dia-chi.js';
import { MediaService } from './phuong-tien-dich-vu.js';
import {
  MediaUploadService,
  type MediaStorageProvider,
  type UploadedMediaFile,
} from './phuong-tien-tai-len-dich-vu.js';
import { MediaNormalizationService } from './phuong-tien-chuan-hoa-dich-vu.js';
import { LocalMediaCatalogService } from './noi-bo-phuong-tien-danh-muc-dich-vu.js';

async function sendMediaResponse(
  media: DriveMediaDownload,
  request: Request,
  response: Response,
  cacheControl: string,
): Promise<void> {
  if (request.aborted || response.destroyed || response.writableEnded) {
    media.stream.destroy();
    return;
  }

  const contentLength =
    media.contentLength ?? (media.statusCode === 200 ? media.size : null);
  if (
    media.statusCode === 200 &&
    contentLength !== null &&
    !request.headers.range
  ) {
    const etag = `"na-media-${contentLength}-${media.mimeType.replace(/[^a-z0-9]/giu, '')}"`;
    response.setHeader('etag', etag);
    if (request.headers['if-none-match'] === etag) {
      media.stream.destroy();
      response.setHeader('cache-control', cacheControl);
      response.status(304).end();
      return;
    }
  }

  response.status(media.statusCode);
  response.setHeader('content-type', media.mimeType);
  response.setHeader('x-content-type-options', 'nosniff');
  response.setHeader('cache-control', cacheControl);
  response.setHeader('accept-ranges', 'bytes');
  if (media.contentRange) {
    response.setHeader('content-range', media.contentRange);
  }
  if (contentLength !== null) {
    response.setHeader('content-length', contentLength);
  }

  try {
    await pipeline(media.stream, response);
  } catch (error) {
    if (request.aborted || response.destroyed || response.writableEnded) {
      return;
    }
    if (response.headersSent) {
      response.destroy(error instanceof Error ? error : undefined);
      return;
    }
    response.removeHeader('content-type');
    response.removeHeader('content-length');
    response.removeHeader('content-range');
    throw error;
  }
}

@Injectable()
export class MediaAccessGuard implements CanActivate {
  constructor(private readonly adminSessionGuard: AdminSessionGuard) {}

  canActivate(_context: ExecutionContext): boolean | Promise<boolean> {
    return this.adminSessionGuard.canActivate(_context);
  }
}

@Controller('media')
export class MediaPageController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Get()
  async showPage(
    @Req() request: Request,
    @Res() response: Response,
    @Query('embed') embeddedMode?: string,
    @Query('dialog') dialogMode?: string,
  ): Promise<void> {
    if (!(await this.adminAuthService.getAdminForRequest(request))) {
      response.redirect('/admin/login');
      return;
    }
    const dialogOverlay =
      embeddedMode === '1' && (dialogMode === 'add' || dialogMode === 'batch');
    response.render('phuong-tien', {
      embedded: embeddedMode === '1',
      dialogOverlay,
    });
  }
}

@Controller('api/media')
@UseGuards(MediaAccessGuard)
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly mediaUploadService: MediaUploadService,
    private readonly mediaNormalizationService: MediaNormalizationService,
    private readonly localMediaCatalogService: LocalMediaCatalogService,
  ) {}

  @Get()
  getRows(
    @Query('q') search = '',
    @Query('page') pageValue = '1',
    @Query('loai') mediaType = '',
    @Query('nguon') mediaSource = '',
  ) {
    const page = Number(pageValue);
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }

    return this.mediaService.getRows(search, page, mediaType, mediaSource);
  }

  @Get('targets')
  getTargets() {
    return this.mediaService.getTargets();
  }

  @Get('local-catalog')
  getLocalCatalog(@Query('loai') mediaType = '') {
    return this.localMediaCatalogService.scan('', mediaType);
  }

  @Get('drive-catalog')
  getDriveCatalog(
    @Query('q') search = '',
    @Query('loai') mediaType = 'image',
    @Query('folder') folder = '',
  ) {
    return this.mediaService.getDriveCatalog(
      search,
      1,
      mediaType,
      true,
      folder,
    );
  }

  @Get('places/:id/drive-catalog')
  async getPlaceDriveCatalog(
    @Param('id') idValue: string,
    @Query('folder') folderValue = 'figures',
  ) {
    const placeId = Number(idValue);
    if (!Number.isSafeInteger(placeId) || placeId < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    if (
      folderValue !== 'figures' &&
      folderValue !== 'artifacts' &&
      folderValue !== 'amenities' &&
      folderValue !== 'images'
    ) {
      throw new BadRequestException('Thư mục ảnh không hợp lệ.');
    }
    const locationFolder = await this.mediaService.getUploadFolder(
      'destination',
      placeId,
    );
    if (!locationFolder) {
      throw new BadRequestException(
        'Không xác định được thư mục của địa điểm.',
      );
    }
    const catalog = await this.mediaService.getDriveCatalog(
      locationFolder,
      1,
      'image',
      true,
      folderValue,
    );
    const location = normalizeDriveCatalogLabel(locationFolder);
    const rows = catalog.rows.filter((row) => {
      if (row.mediaRecord && row.mediaRecord.trang_thai === false) return false;
      return (
        row.folderPath
          .split('/')
          .some((segment) => normalizeDriveCatalogLabel(segment) === location) ||
        normalizeDriveCatalogLabel(row.name).includes(location)
      );
    });
    return {
      ...catalog,
      rows: rows.map((row) => ({
        id: row.id,
        name: row.name,
        mimeType: row.mimeType,
        mediaType: row.mediaType,
        size: row.size,
        folderPath: row.folderPath,
        isPanorama: row.isPanorama,
        url: row.url,
        previewUrl: `/api/public/media/drive/${encodeURIComponent(row.id)}`,
      })),
      total: rows.length,
      pageSize: rows.length,
    };
  }

  @Get('places/:id/drive-media-catalog')
  async getPlaceDriveMediaCatalog(
    @Param('id') idValue: string,
    @Query('loai') mediaType = 'image',
  ) {
    const placeId = Number(idValue);
    if (!Number.isSafeInteger(placeId) || placeId < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    if (!['image', 'video', 'audio'].includes(mediaType)) {
      throw new BadRequestException('Loại media lọc không hợp lệ.');
    }
    const locationFolder = await this.mediaService.getUploadFolder(
      'destination',
      placeId,
    );
    if (!locationFolder) {
      throw new BadRequestException(
        'Không xác định được thư mục của địa điểm.',
      );
    }
    const catalog = await this.mediaService.getDriveCatalog(
      locationFolder,
      1,
      mediaType,
      true,
    );
    const location = normalizeDriveCatalogLabel(locationFolder);
    const rows = catalog.rows.filter((row) => {
      const matchesPlace =
        row.folderPath
          .split('/')
          .some((segment) => normalizeDriveCatalogLabel(segment) === location) ||
        normalizeDriveCatalogLabel(row.name).includes(location);
      return (mediaType !== 'image' || !row.isPanorama) && matchesPlace;
    });
    return {
      ...catalog,
      rows: rows.map((row) => {
        const mediaRecord = row.mediaRecord;
        return {
          id: row.id,
          name: row.name,
          mimeType: row.mimeType,
          mediaType: row.mediaType,
          size: row.size,
          folderPath: row.folderPath,
          url: row.url,
          previewUrl: `/api/public/media/drive/${encodeURIComponent(row.id)}`,
          mediaRecord: mediaRecord
            ? {
                ma_thuc_the: mediaRecord.ma_thuc_the,
                doi_tuong_loai: mediaRecord.doi_tuong_loai,
              }
            : null,
        };
      }),
      total: rows.length,
      pageSize: rows.length,
    };
  }

  @Get('local-files')
  getLocalFiles(
    @Query('q') search = '',
    @Query('loai') mediaType = '',
    @Query('page') pageValue = '1',
  ) {
    const page = Number(pageValue);
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }
    return this.localMediaCatalogService.list(search, mediaType, page);
  }

  @Get('drive-files')
  getDriveFiles(
    @Query('q') search = '',
    @Query('loai') mediaType = 'image',
    @Query('page') pageValue = '1',
    @Query('folder') folder = '',
  ) {
    const page = Number(pageValue);
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }
    return this.mediaService.getDriveCatalog(
      search,
      page,
      mediaType,
      false,
      folder,
    );
  }

  @Get('panoramas')
  get360Panoramas(@Query('exclude') excludeId?: string) {
    return this.mediaService.get360Panoramas(excludeId);
  }

  @Get('featured-panoramas')
  getFeaturedPanoramas() {
    return this.mediaService.getFeaturedPanoramas();
  }

  @Put('featured-panoramas')
  setFeaturedPanoramas(@Body() body: unknown) {
    return this.mediaService.setFeaturedPanoramas(body);
  }

  @Get('featured-background')
  getFeaturedBackgroundMedia() {
    return this.mediaService.getFeaturedBackgroundMedia();
  }

  @Put('featured-background')
  setFeaturedBackgroundMedia(@Body() body: unknown) {
    return this.mediaService.setFeaturedBackgroundMedia(body);
  }

  @Get('destinations/:id/cover-images')
  getDestinationCoverImages(@Param('id') id: string) {
    return this.mediaService.getDestinationCoverImages(id);
  }

  @Put('destinations/:id/cover-images')
  setDestinationCoverImages(@Param('id') id: string, @Body() body: unknown) {
    return this.mediaService.setDestinationCoverImages(id, body);
  }

  @Get(':id/hotspots')
  get360Hotspots(@Param('id') id: string) {
    return this.mediaService.get360Hotspots(id);
  }

  @Put(':id/hotspots')
  replace360Hotspots(@Param('id') id: string, @Body() body: unknown) {
    return this.mediaService.replace360Hotspots(id, body);
  }

  @Get(':id')
  getRow(@Param('id') id: string) {
    return this.mediaService.getRow(id);
  }

  @Post(':id/normalize')
  normalize(@Param('id') id: string) {
    return this.mediaNormalizationService.normalize(id);
  }

  @Post('match-targets')
  matchTargets(@Body() body: unknown) {
    return this.mediaService.matchMediaTargets(body);
  }

  @Post('check-existing')
  checkExisting(@Body() body: unknown) {
    return this.mediaService.checkExistingMediaNames(body);
  }

  @Post(':id/replace-url')
  replaceFromUrl(@Param('id') id: string, @Body() body: unknown) {
    return this.mediaService.replaceFromUrl(id, body);
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_request, _file, callback) => callback(null, tmpdir()),
        filename: (_request, file, callback) => {
          const extension = extname(file.originalname)
            .toLowerCase()
            .replace(/[^a-z0-9.]/gu, '')
            .slice(0, 20);
          callback(null, `${randomUUID()}${extension}`);
        },
      }),
      limits: { files: 1 },
      fileFilter: (_request, file, callback) => {
        const extension = extname(file.originalname)
          .toLocaleLowerCase('en-US')
          .replace(/^\./u, '');
        const audioExtensions = new Set([
          'mp3',
          'wav',
          'm4a',
          'aac',
          'ogg',
          'opus',
          'flac',
          'wma',
        ]);
        if (
          !/^(image|audio|video)\//iu.test(file.mimetype) &&
          !audioExtensions.has(extension)
        ) {
          callback(
            new BadRequestException(
              'Chỉ chấp nhận tệp hình ảnh, âm thanh hoặc video.',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  upload(
    @UploadedFile() file: UploadedMediaFile | undefined,
    @Query('targetType') targetType?: string,
    @Query('targetId') targetId?: string,
    @Query('publicName') publicName?: string,
    @Query('storageFolder') storageFolderValue?: string,
    @Query('storageProvider') storageProviderValue?: string,
  ): Promise<unknown> {
    if (
      storageFolderValue &&
      storageFolderValue !== 'images360' &&
      storageFolderValue !== 'figures' &&
      storageFolderValue !== 'artifacts' &&
      storageFolderValue !== 'amenities'
    ) {
      throw new BadRequestException('Thư mục lưu media không hợp lệ.');
    }
    if (
      storageProviderValue &&
      storageProviderValue !== 'drive' &&
      storageProviderValue !== 'local'
    ) {
      throw new BadRequestException('Nơi lưu media không hợp lệ.');
    }
    const storageProvider: MediaStorageProvider =
      storageProviderValue === 'local' ? 'local' : 'drive';
    const storageFolder: DriveMediaFolder | null =
      storageFolderValue === 'images360'
        ? 'images360'
        : storageFolderValue === 'figures'
          ? 'figures'
          : storageFolderValue === 'artifacts'
            ? 'artifacts'
            : storageFolderValue === 'amenities'
              ? 'amenities'
              : null;
    return this.resolveUploadFolder(targetType, targetId).then((folder) => {
      if (storageFolder) {
        if (storageProvider === 'drive') {
          return this.mediaUploadService.upload(
            file,
            folder,
            publicName ?? null,
            storageFolder,
          );
        }
        return this.mediaUploadService.upload(
          file,
          folder,
          publicName ?? null,
          storageFolder,
          storageProvider,
        );
      }
      if (publicName) {
        if (storageProvider === 'drive') {
          return this.mediaUploadService.upload(file, folder, publicName);
        }
        return this.mediaUploadService.upload(
          file,
          folder,
          publicName,
          null,
          storageProvider,
        );
      }
      if (storageProvider === 'local') {
        return this.mediaUploadService.upload(
          file,
          folder,
          null,
          null,
          storageProvider,
        );
      }
      return this.mediaUploadService.upload(file, folder);
    });
  }

  @Post()
  create(@Body() body: unknown) {
    return this.mediaService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    return this.mediaService.update(id, body);
  }

  @Delete('images')
  deleteAllImages() {
    return this.mediaService.deleteAllImages();
  }

  @Delete('section-media/:id')
  hideSectionMedia(@Param('id') id: string) {
    return this.mediaService.hideSectionMedia(id);
  }

  @Delete('section-images/:id')
  hideSectionImage(@Param('id') id: string) {
    return this.mediaService.hideSectionImage(id);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.mediaService.delete(id);
  }

  private async resolveUploadFolder(
    targetType: string | undefined,
    targetId: string | undefined,
  ): Promise<string | null> {
    if (!targetType || !targetId) return null;
    return this.mediaService.getUploadFolder(targetType, targetId);
  }
}

@Controller('api/area-manager/places')
@UseGuards(AreaManagerSessionGuard)
export class AreaManagerProposalMediaUploadController {
  constructor(
    private readonly areaManagerService: AreaManagerService,
    private readonly mediaService: MediaService,
    private readonly mediaUploadService: MediaUploadService,
  ) {}

  @Get(':id/drive-catalog')
  async getDriveCatalog(
    @Req() request: Request,
    @Param('id') idValue: string,
    @Query('folder') folderValue = 'figures',
  ) {
    const placeId = Number(idValue);
    if (!Number.isSafeInteger(placeId) || placeId < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    if (
      folderValue !== 'figures' &&
      folderValue !== 'artifacts' &&
      folderValue !== 'amenities' &&
      folderValue !== 'images'
    ) {
      throw new BadRequestException('Thư mục ảnh không hợp lệ.');
    }
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    const requiredPermission = folderValue === 'images' ? 'media' : folderValue;
    if (!manager.permissions.includes(requiredPermission)) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền xem ảnh của loại nội dung này.',
      );
    }
    const locationFolder = await this.mediaService.getUploadFolder(
      'destination',
      placeId,
    );
    if (!locationFolder) {
      throw new BadRequestException(
        'Không xác định được thư mục của địa điểm.',
      );
    }
    const catalog = await this.mediaService.getDriveCatalog(
      locationFolder,
      1,
      'image',
      true,
      folderValue,
    );
    const rows = catalog.rows.filter((row) => {
      if (!row.mediaRecord || row.mediaRecord.trang_thai === false)
        return false;
      return (
        row.folderPath
          .split('/')
          .some(
            (segment) => normalizeDriveCatalogLabel(segment) === locationFolder,
          ) || normalizeDriveCatalogLabel(row.name).includes(locationFolder)
      );
    });
    return {
      ...catalog,
      rows: rows.map((row) => {
        return {
          id: row.id,
          name: row.name,
          mimeType: row.mimeType,
          mediaType: row.mediaType,
          size: row.size,
          folderPath: row.folderPath,
          isPanorama: row.isPanorama,
          url: row.url,
          previewUrl: `/api/public/media/drive/${encodeURIComponent(row.id)}`,
        };
      }),
      total: rows.length,
      pageSize: rows.length,
    };
  }

  @Get(':id/drive-media-catalog')
  async getPlaceDriveMediaCatalog(
    @Req() request: Request,
    @Param('id') idValue: string,
    @Query('loai') mediaType = 'image',
  ) {
    const placeId = Number(idValue);
    if (!Number.isSafeInteger(placeId) || placeId < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    if (!['image', 'video', 'audio'].includes(mediaType)) {
      throw new BadRequestException('Loại media lọc không hợp lệ.');
    }
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    if (!manager.permissions.includes('media')) {
      throw new ForbiddenException('Bạn không được cấp quyền xem media.');
    }
    const locationFolder = await this.mediaService.getUploadFolder(
      'destination',
      placeId,
    );
    if (!locationFolder) {
      throw new BadRequestException(
        'Không xác định được thư mục của địa điểm.',
      );
    }
    const catalog = await this.mediaService.getDriveCatalog(
      locationFolder,
      1,
      mediaType,
      true,
    );
    const location = normalizeDriveCatalogLabel(locationFolder);
    const rows = catalog.rows.filter((row) => {
      const matchesPlace =
        row.folderPath
          .split('/')
          .some(
            (segment) => normalizeDriveCatalogLabel(segment) === location,
          ) || normalizeDriveCatalogLabel(row.name).includes(location);
      return (
        (mediaType !== 'image' || !row.isPanorama) && matchesPlace
      );
    });
    return {
      ...catalog,
      rows: rows.map((row) => {
        const mediaRecord = row.mediaRecord;
        return {
          id: row.id,
          name: row.name,
          mimeType: row.mimeType,
          mediaType: row.mediaType,
          size: row.size,
          folderPath: row.folderPath,
          url: row.url,
          previewUrl: `/api/public/media/drive/${encodeURIComponent(row.id)}`,
          mediaRecord: mediaRecord
            ? {
                ma_thuc_the: mediaRecord.ma_thuc_the,
                doi_tuong_loai: mediaRecord.doi_tuong_loai,
              }
            : null,
        };
      }),
      total: rows.length,
      pageSize: rows.length,
    };
  }

  @Post(':id/proposals/media-upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_request, _file, callback) => callback(null, tmpdir()),
        filename: (_request, file, callback) => {
          const extension = extname(file.originalname)
            .toLowerCase()
            .replace(/[^a-z0-9.]/gu, '')
            .slice(0, 20);
          callback(null, `${randomUUID()}${extension}`);
        },
      }),
      limits: { files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!/^(image|video)\//iu.test(file.mimetype)) {
          callback(
            new BadRequestException(
              'Chỉ chấp nhận ảnh hoặc video cho nội dung.',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async upload(
    @Req() request: Request,
    @Param('id') idValue: string,
    @UploadedFile() file: UploadedMediaFile | undefined,
    @Query('publicName') publicName?: string,
  ): Promise<unknown> {
    const placeId = Number(idValue);
    if (!Number.isSafeInteger(placeId) || placeId < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    if (!manager.permissions.includes('media')) {
      throw new ForbiddenException('Bạn không được cấp quyền tải media.');
    }
    const folder = await this.mediaService.getUploadFolder(
      'destination',
      placeId,
    );
    return this.mediaUploadService.upload(file, folder, publicName ?? null);
  }

  @Post(':id/proposals/media')
  async createProposedMedia(
    @Req() request: Request,
    @Param('id') idValue: string,
    @Body() body: unknown,
  ) {
    const placeId = Number(idValue);
    if (!Number.isSafeInteger(placeId) || placeId < 1) {
      throw new BadRequestException('Mã địa điểm không hợp lệ.');
    }
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    if (!manager.permissions.includes('media')) {
      throw new ForbiddenException('Bạn không được cấp quyền tải media.');
    }
    if (
      typeof body !== 'object' ||
      body === null ||
      Array.isArray(body)
    ) {
      throw new BadRequestException('Thông tin media không hợp lệ.');
    }
    const media = body as Record<string, unknown>;
    if (!['image', 'audio', 'video'].includes(String(media.loai_media))) {
      throw new BadRequestException('Loại media không hợp lệ.');
    }
    const locationFolder = await this.mediaService.getUploadFolder(
      'destination',
      placeId,
    );
    if (!locationFolder) {
      throw new BadRequestException(
        'Không xác định được thư mục của địa điểm.',
      );
    }
    const fileId =
      typeof media.duong_dan_file === 'string'
        ? googleDriveFileId(media.duong_dan_file)
        : null;
    const catalog = await this.mediaService.getDriveCatalog(
      locationFolder,
      1,
      String(media.loai_media),
      true,
    );
    const isInPlaceDrive = catalog.rows.some(
      (row) =>
        row.id === fileId &&
        (media.loai_media !== 'image' || !row.isPanorama) &&
        (row.folderPath
          .split('/')
          .some(
            (segment) =>
              normalizeDriveCatalogLabel(segment) ===
              normalizeDriveCatalogLabel(locationFolder),
          ) ||
          normalizeDriveCatalogLabel(row.name).includes(
            normalizeDriveCatalogLabel(locationFolder),
          )),
    );
    if (!isInPlaceDrive) {
      throw new BadRequestException(
        'Chỉ được chọn media có sẵn trong thư mục Drive của địa điểm này.',
      );
    }
    return this.mediaService.create({
      targetType: 'destination',
      targetId: placeId,
      loai_media: media.loai_media,
      tieu_de: media.tieu_de,
      duong_dan_file: media.duong_dan_file,
      duong_dan_local: media.duong_dan_local,
      trang_thai: false,
    });
  }
}

function normalizeDriveCatalogLabel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .replace(/[đ]/giu, 'd')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9-]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}

@Controller('api/public/panoramas')
export class PublicPanoramaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get('360')
  getPublic360Catalog() {
    return this.mediaService.getPublic360Catalog();
  }

  @Get('360/featured')
  getFeaturedPanorama() {
    return this.mediaService.getFeaturedPanoramas();
  }

  @Get('360/:id/image')
  async getPublic360Image(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const media = await this.mediaService.getPublic360Media(
      id,
      request.headers.range,
    );
    await sendMediaResponse(
      media,
      request,
      response,
      'public, max-age=86400, stale-while-revalidate=604800',
    );
  }
}

@Controller('api/public/destinations')
export class PublicDestinationImageController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':id/image')
  async getPublicDestinationImage(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const media = await this.mediaService.getPublicDestinationImage(
      id,
      request.headers.range,
    );
    await sendMediaResponse(
      media,
      request,
      response,
      'public, max-age=86400, stale-while-revalidate=604800',
    );
  }
}

@Controller('api/public/events')
export class PublicEventImageController {
  constructor(private readonly mediaService: MediaService) {}

  @Get('image')
  async getPublicEventImage(
    @Query('source') source: string | undefined,
    @Query('id') id: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const media = await this.mediaService.getPublicEventImage(
      source ?? '',
      id ?? '',
      request.headers.range,
    );
    await sendMediaResponse(
      media,
      request,
      response,
      'public, max-age=86400, stale-while-revalidate=604800',
    );
  }
}

@Controller('api/public/media')
export class PublicMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get('featured-background')
  getFeaturedBackgroundMedia() {
    return this.mediaService.getPublicFeaturedBackgroundMedia();
  }

  @Get('drive/:fileId')
  async getPublicDriveMedia(
    @Param('fileId') fileId: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const media = await this.mediaService.getPublicDriveMedia(
      fileId,
      request.headers.range,
    );
    await sendMediaResponse(
      media,
      request,
      response,
      'public, max-age=86400, stale-while-revalidate=604800',
    );
  }
}

@Controller('api/media/drive')
@UseGuards(UserOrAdminSessionGuard)
export class DriveMediaController {
  constructor(private readonly googleDriveStorage: GoogleDriveStorageService) {}

  @Head(':fileId')
  async headMedia(
    @Param('fileId') fileId: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const media = await this.googleDriveStorage.getMediaInfo(fileId);
    response.setHeader('content-type', media.mimeType);
    response.setHeader('x-content-type-options', 'nosniff');
    response.setHeader('cache-control', 'private, max-age=3600');
    response.setHeader('accept-ranges', 'bytes');
    if (media.size !== null) {
      response.setHeader('content-length', media.size);
    }
  }

  @Get(':fileId')
  async showMedia(
    @Param('fileId') fileId: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const media = await this.googleDriveStorage.downloadMedia(
      fileId,
      request.headers.range,
    );
    await sendMediaResponse(media, request, response, 'private, max-age=86400');
  }
}
