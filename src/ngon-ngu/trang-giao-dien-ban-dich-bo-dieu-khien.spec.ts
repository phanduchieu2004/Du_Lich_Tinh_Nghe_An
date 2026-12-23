import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { SiteUiTranslationsController } from './trang-giao-dien-ban-dich-bo-dieu-khien.js';
import { SiteUiTranslationsService } from './trang-giao-dien-ban-dich-dich-vu.js';

describe('SiteUiTranslationsController', () => {
  let app: INestApplication;
  const translationsService = {
    getTranslations: vi.fn(),
    getDatabaseColumnLabels: vi.fn(),
  };

  beforeEach(async () => {
    translationsService.getTranslations.mockResolvedValue({
      language: 'lo',
      translations: [{ key: 'text:Đăng nhập', value: 'ເຂົ້າລະບົບ' }],
    });
    translationsService.getDatabaseColumnLabels.mockResolvedValue({
      language: 'en',
      labels: { ma_thuc_the: 'Entity code' },
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [SiteUiTranslationsController],
      providers: [
        { provide: SiteUiTranslationsService, useValue: translationsService },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('returns translations for the requested supported language', async () => {
    await request(app.getHttpServer())
      .get('/api/site-ui-translations?lang=lo')
      .expect('Cache-Control', 'no-store')
      .expect(200)
      .expect({
        language: 'lo',
        translations: [{ key: 'text:Đăng nhập', value: 'ເຂົ້າລະບົບ' }],
      });
    expect(translationsService.getTranslations).toHaveBeenCalledWith('lo');
  });

  it('returns localized database column labels without caching them', async () => {
    await request(app.getHttpServer())
      .get('/api/site-ui-translations/database-columns?lang=en')
      .expect('Cache-Control', 'no-store')
      .expect(200, {
        language: 'en',
        labels: { ma_thuc_the: 'Entity code' },
      });
    expect(translationsService.getDatabaseColumnLabels).toHaveBeenCalledWith(
      'en',
    );
  });

  it('rejects unsupported language codes', async () => {
    await request(app.getHttpServer())
      .get('/api/site-ui-translations?lang=fr')
      .expect(400);
    expect(translationsService.getTranslations).not.toHaveBeenCalled();
  });
});
