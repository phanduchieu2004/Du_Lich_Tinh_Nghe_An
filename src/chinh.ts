import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { raw } from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextFunction, Request, Response } from 'express';
import { AppModule, ObserveInstrument } from './ung-dung.mo-dun.js';
import { ApiManagementService } from './admin/api-management/quan-ly-api-dich-vu.js';
import { configureViews } from './cau-hinh-giao-dien.js';
import { localMediaRootDirectory } from './media/noi-bo-phuong-tien-tien-ich.js';
import { resolveRuntimeAssetDirectory } from './thoi-gian-chay-tai-san.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  const apiManagement = app.get(ApiManagementService);
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (
      apiManagement.isDocsResource(request.path) &&
      apiManagement.isDocsAccessClosedNow()
    ) {
      response.sendStatus(404);
      return;
    }
    if (!apiManagement.isRequestEnabled(request.method, request.path)) {
      response.status(503).json({
        statusCode: 503,
        message: 'API này đang tạm đóng bởi quản trị viên.',
      });
      return;
    }
    next();
  });
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: '*',
    exposedHeaders: '*',
  });
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.removeHeader('X-Frame-Options');
    response.setHeader('Content-Security-Policy', 'frame-ancestors *');
    next();
  });
  app.use(
    ['/api/vr360-custom/upload', '/api/v1/vr360/scenes/upload'],
    raw({ type: ['application/octet-stream', 'image/*'], limit: '45mb' }),
  );
  configureViews(app);
  const appDirectory = dirname(fileURLToPath(import.meta.url));
  const migrationMediaDirectory = join(process.cwd(), 'database', 'migrations');
  const databaseDirectory = join(process.cwd(), 'database');
  const vr360AssetDirectory = join(
    process.cwd(),
    'vr360-api',
    'assets',
    'vr360',
  );
  const legacyMediaDirectory = join(process.cwd(), '..', 'media');
  const localMediaDirectory = localMediaRootDirectory(
    process.env.MEDIA_STORAGE_DIRECTORY,
  );
  const publicDirectory = resolveRuntimeAssetDirectory(
    join(appDirectory, 'public'),
    join(process.cwd(), 'src', 'public'),
  );
  app.useStaticAssets(publicDirectory);
  app.useStaticAssets(vr360AssetDirectory, {
    prefix: '/vr360-assets/vr360',
  });
  app.useStaticAssets(join(process.cwd(), 'node_modules', 'swagger-ui-dist'), {
    prefix: '/swagger-ui',
  });
  app.useStaticAssets(join(databaseDirectory, 'images'), {
    prefix: '/media-files',
  });
  app.useStaticAssets(join(databaseDirectory, 'hien-vat'), {
    prefix: '/media-files/hien-vat',
  });
  app.useStaticAssets(join(process.cwd(), 'images360'), {
    prefix: '/media-files/images360',
  });
  app.useStaticAssets(join(databaseDirectory, 'images360'), {
    prefix: '/media-files/images360',
  });
  app.useStaticAssets(join(databaseDirectory, 'audio'), {
    prefix: '/media-files/audio',
  });
  app.useStaticAssets(join(databaseDirectory, 'video'), {
    prefix: '/media-files/video',
  });
  app.useStaticAssets(join(migrationMediaDirectory, 'images'), {
    prefix: '/media-files',
  });
  app.useStaticAssets(join(migrationMediaDirectory, 'video'), {
    prefix: '/media-files/video',
  });
  app.useStaticAssets(join(migrationMediaDirectory, 'audio'), {
    prefix: '/media-files/audio',
  });
  app.useStaticAssets(join(legacyMediaDirectory, 'images'), {
    prefix: '/media-files',
  });
  app.useStaticAssets(join(localMediaDirectory, 'video'), {
    prefix: '/media-files/video',
  });
  app.useStaticAssets(join(localMediaDirectory, 'audio'), {
    prefix: '/media-files/audio',
  });
  app.useStaticAssets(join(legacyMediaDirectory, 'video'), {
    prefix: '/media-files/video',
  });
  app.useStaticAssets(join(legacyMediaDirectory, 'audio'), {
    prefix: '/media-files/audio',
  });
  app.useStaticAssets(join(process.cwd(), 'downloads'), {
    prefix: '/downloads',
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
