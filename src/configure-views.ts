import { NestExpressApplication } from '@nestjs/platform-express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function configureViews(app: NestExpressApplication): void {
  const viewsDirectory = join(dirname(fileURLToPath(import.meta.url)), 'views');
  app.setBaseViewsDir(viewsDirectory);
  app.setViewEngine('ejs');
  app.getHttpAdapter().getInstance().locals.webAppUrl =
    process.env.PWA_APP_URL?.trim() ||
    (process.env.NODE_ENV === 'production'
      ? '/app/'
      : 'http://127.0.0.1:5173/');
}
