import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextFunction, Request, Response } from 'express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { configureViews } from './configure-views.js';
import {
  localMediaImageDirectory,
  localMediaRootDirectory,
} from './media/local-media-image.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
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
  configureViews(app);
  const appDirectory = dirname(fileURLToPath(import.meta.url));
  const migrationMediaDirectory = join(
    process.cwd(),
    'database',
    'migrations',
  );
  const databaseDirectory = join(process.cwd(), 'database');
  const legacyMediaDirectory = join(process.cwd(), '..', 'media');
  const localMediaDirectory = localMediaRootDirectory(
    process.env.MEDIA_STORAGE_DIRECTORY,
  );
  app.useStaticAssets(join(appDirectory, 'public'));
  app.useStaticAssets(
    join(process.cwd(), 'node_modules', 'swagger-ui-dist'),
    { prefix: '/swagger-ui' },
  );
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
  app.useStaticAssets(
    join(migrationMediaDirectory, 'images'),
    { prefix: '/media-files' },
  );
  app.useStaticAssets(
    join(migrationMediaDirectory, 'video'),
    { prefix: '/media-files/video' },
  );
  app.useStaticAssets(
    join(migrationMediaDirectory, 'audio'),
    { prefix: '/media-files/audio' },
  );
  app.useStaticAssets(
    localMediaImageDirectory(
      process.env.MEDIA_IMAGE_DIRECTORY || join(localMediaDirectory, 'images'),
    ),
    { prefix: '/media-files' },
  );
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
