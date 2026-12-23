import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminAuthService } from './quan-tri-xac-thuc-dich-vu.js';
import { AdminSessionGuard } from './quan-tri-bo-dieu-khien.js';
import { AdminSiteUiTranslationsController } from './quan-tri-trang-giao-dien-ban-dich-bo-dieu-khien.js';
import { SiteUiTranslationsService } from '../ngon-ngu/trang-giao-dien-ban-dich-dich-vu.js';

describe('AdminSiteUiTranslationsController', () => {
  let app: INestApplication;
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue(null),
  };
  const translationsService = {
    getAdminTranslations: vi.fn(),
    getAdminPages: vi.fn(),
    updateAdminTranslation: vi.fn(),
  };

  beforeEach(async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    translationsService.getAdminTranslations.mockResolvedValue([
      {
        key: 'key:admin.language-management',
        elementType: 'text',
        pages: ['language-management'],
        vi: 'Quản lý ngôn ngữ',
        en: 'Language management',
        lo: 'ການຈັດການພາສາ',
        updatedAt: '2026-12-11T00:00:00.000Z',
      },
    ]);
    translationsService.getAdminPages.mockResolvedValue([
      { key: 'all', label: 'All pages' },
      { key: 'home', label: 'Home page' },
    ]);
    translationsService.updateAdminTranslation.mockResolvedValue({
      key: 'key:admin.language-management',
      elementType: 'text',
      vi: 'Quản lý ngôn ngữ',
      en: 'Language management',
      lo: 'ການຈັດການພາສາ',
      updatedAt: '2026-12-11T00:00:00.000Z',
    });

    const moduleRef = await Test.createTestingModule({
      controllers: [AdminSiteUiTranslationsController],
      providers: [
        AdminSessionGuard,
        { provide: AdminAuthService, useValue: adminAuthService },
        {
          provide: SiteUiTranslationsService,
          useValue: translationsService,
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('requires an administrator session to list translations', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/site-ui-translations')
      .expect(401);
    expect(translationsService.getAdminTranslations).not.toHaveBeenCalled();
  });

  it('lists translations for an authenticated administrator', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/admin/site-ui-translations')
      .expect(200)
      .expect((response) => {
        expect(response.body[0]).toMatchObject({
          key: 'key:admin.language-management',
          elementType: 'text',
          en: 'Language management',
        });
      });
    expect(translationsService.getAdminTranslations).toHaveBeenCalledOnce();
  });

  it('requires an administrator session to list page filters', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/site-ui-translations/pages')
      .expect(401);
    expect(translationsService.getAdminPages).not.toHaveBeenCalled();
  });

  it('returns page filter labels in the requested language', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/api/admin/site-ui-translations/pages?lang=en')
      .set('x-admin-request', '1')
      .expect(200)
      .expect((response) => {
        expect(response.body).toEqual([
          { key: 'all', label: 'All pages' },
          { key: 'home', label: 'Home page' },
        ]);
      });
    expect(translationsService.getAdminPages).toHaveBeenCalledWith('en');
  });

  it('updates all three languages through the protected endpoint', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    const translations = {
      vi: 'Quản lý ngôn ngữ',
      en: 'Language management',
      lo: 'ການຈັດການພາສາ',
    };

    await request(app.getHttpServer())
      .patch('/api/admin/site-ui-translations')
      .set('x-admin-request', '1')
      .send({ key: 'key:admin.language-management', ...translations })
      .expect(200);
    expect(translationsService.updateAdminTranslation).toHaveBeenCalledWith(
      'key:admin.language-management',
      translations,
    );
  });

  it('rejects empty translations and missing admin request headers', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    const input = {
      key: 'key:admin.language-management',
      vi: '',
      en: '',
      lo: '',
    };

    await request(app.getHttpServer())
      .patch('/api/admin/site-ui-translations')
      .send(input)
      .expect(403);
    await request(app.getHttpServer())
      .patch('/api/admin/site-ui-translations')
      .set('x-admin-request', '1')
      .send(input)
      .expect(400);
    expect(translationsService.updateAdminTranslation).not.toHaveBeenCalled();
  });
});
