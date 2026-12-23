import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { raw } from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzip } from 'node:zlib';
import type { NextFunction, Request, Response } from 'express';
import { AppModule, ObserveInstrument } from './ung-dung.mo-dun.js';
import { ApiManagementService } from './admin/api-management/quan-ly-api-dich-vu.js';
import { configureViews } from './cau-hinh-giao-dien.js';
import { localMediaRootDirectory } from './media/noi-bo-phuong-tien-tien-ich.js';
import { resolveRuntimeAssetDirectory } from './thoi-gian-chay-tai-san.js';

const COMPRESSIBLE_CONTENT_TYPE =
  /^(?:application\/json|application\/javascript|text\/|image\/svg\+xml)/i;

function createGzipMiddleware() {
  return (request: Request, response: Response, next: NextFunction) => {
    const acceptEncoding = String(request.headers['accept-encoding'] || '');
    if (
      request.method === 'HEAD' ||
      !acceptEncoding.includes('gzip') ||
      request.path.startsWith('/api/public/media/drive/') ||
      request.path.startsWith('/api/media/drive/')
    ) {
      next();
      return;
    }

    const originalSend = response.send.bind(response);
    response.send = ((body?: unknown) => {
      if (
        response.headersSent ||
        response.getHeader('Content-Encoding') ||
        body === undefined ||
        body === null
      ) {
        return originalSend(body);
      }
      const contentType = String(response.getHeader('Content-Type') || '');
      const isJsonBody = typeof body === 'object' && !Buffer.isBuffer(body);
      if (!isJsonBody && contentType && !COMPRESSIBLE_CONTENT_TYPE.test(contentType)) {
        return originalSend(body);
      }
      const buffer = Buffer.isBuffer(body)
        ? body
        : typeof body === 'string'
          ? Buffer.from(body)
          : Buffer.from(JSON.stringify(body));
      if (buffer.length < 1024) {
        return originalSend(body);
      }
      if (!contentType) {
        if (isJsonBody) {
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
        } else if (typeof body === 'string') {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
        } else {
          return originalSend(body);
        }
      }
      gzip(buffer, { level: 4 }, (error, compressed) => {
        if (error || response.headersSent) {
          originalSend(buffer);
          return;
        }
        response.setHeader('Content-Encoding', 'gzip');
        response.setHeader('Vary', 'Accept-Encoding');
        response.setHeader('Content-Length', String(compressed.length));
        response.end(compressed);
      });
      return response;
    }) as typeof response.send;
    next();
  };
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  app.use(createGzipMiddleware());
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
  const publicCache = { maxAge: '1h', etag: true };
  const mediaCache = { maxAge: '7d', etag: true };
  app.useStaticAssets(publicDirectory, publicCache);
  app.useStaticAssets(vr360AssetDirectory, {
    prefix: '/vr360-assets/vr360',
    ...mediaCache,
  });
  app.useStaticAssets(join(process.cwd(), 'node_modules', 'swagger-ui-dist'), {
    prefix: '/swagger-ui',
    ...mediaCache,
  });
  app.useStaticAssets(join(databaseDirectory, 'images'), {
    prefix: '/media-files',
    ...mediaCache,
  });
  app.useStaticAssets(join(databaseDirectory, 'hien-vat'), {
    prefix: '/media-files/hien-vat',
    ...mediaCache,
  });
  app.useStaticAssets(join(process.cwd(), 'images360'), {
    prefix: '/media-files/images360',
    ...mediaCache,
  });
  app.useStaticAssets(join(databaseDirectory, 'images360'), {
    prefix: '/media-files/images360',
    ...mediaCache,
  });
  app.useStaticAssets(join(databaseDirectory, 'audio'), {
    prefix: '/media-files/audio',
    ...mediaCache,
  });
  app.useStaticAssets(join(databaseDirectory, 'video'), {
    prefix: '/media-files/video',
    ...mediaCache,
  });
  app.useStaticAssets(join(migrationMediaDirectory, 'images'), {
    prefix: '/media-files',
    ...mediaCache,
  });
  app.useStaticAssets(join(migrationMediaDirectory, 'video'), {
    prefix: '/media-files/video',
    ...mediaCache,
  });
  app.useStaticAssets(join(migrationMediaDirectory, 'audio'), {
    prefix: '/media-files/audio',
    ...mediaCache,
  });
  app.useStaticAssets(join(legacyMediaDirectory, 'images'), {
    prefix: '/media-files',
    ...mediaCache,
  });
  app.useStaticAssets(join(localMediaDirectory, 'video'), {
    prefix: '/media-files/video',
    ...mediaCache,
  });
  app.useStaticAssets(join(localMediaDirectory, 'audio'), {
    prefix: '/media-files/audio',
    ...mediaCache,
  });
  app.useStaticAssets(join(legacyMediaDirectory, 'video'), {
    prefix: '/media-files/video',
    ...mediaCache,
  });
  app.useStaticAssets(join(legacyMediaDirectory, 'audio'), {
    prefix: '/media-files/audio',
    ...mediaCache,
  });
  app.useStaticAssets(join(process.cwd(), 'downloads'), {
    prefix: '/downloads',
    ...mediaCache,
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
