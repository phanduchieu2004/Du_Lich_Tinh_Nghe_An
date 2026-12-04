import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { raw } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { configureViews } from './configure-views.js';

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
  const projectDirectory = join(appDirectory, '..');
  const migrationMediaDirectory = join(
    process.cwd(),
    'database',
    'migrations',
  );
  app.useStaticAssets(join(appDirectory, 'public'));
  app.useStaticAssets(join(projectDirectory, 'vr360-api', 'assets', 'vr360'), {
    prefix: '/vr360-assets/vr360',
  });
  app.use(
    ['/api/vr360-custom/upload', '/api/v1/vr360/scenes/upload'],
    raw({ type: ['application/octet-stream', 'image/*'], limit: '45mb' }),
  );
  app.useStaticAssets(
    join(process.cwd(), 'node_modules', 'swagger-ui-dist'),
    { prefix: '/swagger-ui' },
  );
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
  app.useStaticAssets(join(process.cwd(), 'downloads'), {
    prefix: '/downloads',
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
