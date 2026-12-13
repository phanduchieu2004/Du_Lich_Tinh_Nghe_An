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
import { AdminSessionGuard } from '../admin/admin.controller.js';
import { AdminAuthService } from '../admin/admin-auth.service.js';
import {
  AreaManagerSessionGuard,
} from '../admin/area-manager.controller.js';
import { AreaManagerService } from '../admin/area-manager.service.js';
import { UserOrAdminSessionGuard } from '../user-auth/user-or-admin-session.guard.js';
import {
  GoogleDriveStorageService,
  type DriveMediaFolder,
  type DriveMediaDownload,
} from './google-drive-storage.service.js';
import { MediaService } from './media.service.js';
import {
  MediaUploadService,
  type MediaStorageProvider,
  type UploadedMediaFile,
} from './media-upload.service.js';
import { MediaNormalizationService } from './media-normalization.service.js';
import { LocalMediaCatalogService } from './local-media-catalog.service.js';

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

  response.status(media.statusCode);
  response.setHeader('content-type', media.mimeType);
  response.setHeader('x-content-type-options', 'nosniff');
  response.setHeader('cache-control', cacheControl);
  response.setHeader('accept-ranges', 'bytes');
  if (media.contentRange) {
    response.setHeader('content-range', media.contentRange);
  }
  const contentLength =
    media.contentLength ?? (media.statusCode === 200 ? media.size : null);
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
      embeddedMode === '1' &&
      (dialogMode === 'add' || dialogMode === 'batch');
    response.render('media', {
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
  ) {
    return this.mediaService.getDriveCatalog(search, 1, mediaType, true);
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
  ) {
    const page = Number(pageValue);
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }
    return this.mediaService.getDriveCatalog(search, page, mediaType);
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
  replaceFromUrl(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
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
            new BadRequestException('Chỉ chấp nhận ảnh hoặc video cho nội dung.'),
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
    await sendMediaResponse(media, request, response, 'public, max-age=900');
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
    await sendMediaResponse(media, request, response, 'public, max-age=900');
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
    await sendMediaResponse(media, request, response, 'public, max-age=900');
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
    await sendMediaResponse(media, request, response, 'public, max-age=900');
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
    await sendMediaResponse(
      media,
      request,
      response,
      'private, max-age=3600',
    );
  }
}
