import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  HandbookController,
  HandbookManagementGuard,
  HandbookPageController,
} from './handbook-bo-dieu-khien.js';
import { TestService } from './kiem-thu-dich-vu.js';
import { BilingualContentService } from '../ngon-ngu/ngon-ngu-dich-vu.js';
import { AdminSessionGuard } from '../admin/quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { configureViews } from '../cau-hinh-giao-dien.js';

describe('HandbookController', () => {
  let app: INestApplication;
  const testService = {
    getHandbooks: vi.fn().mockResolvedValue([]),
    getHandbookFile: vi.fn(),
    createHandbook: vi.fn().mockResolvedValue({ id: 1, title: 'Cẩm nang' }),
    updateHandbook: vi.fn(),
    deleteHandbook: vi.fn(),
  };
  const bilingualContent = new BilingualContentService();
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    }),
  };
  beforeEach(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [HandbookController, HandbookPageController],
      providers: [
        HandbookManagementGuard,
        AdminSessionGuard,
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: TestService, useValue: testService },
        { provide: BilingualContentService, useValue: bilingualContent },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureViews(app as NestExpressApplication);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('renders handbook controls without the standalone page heading in embedded mode', async () => {
    const response = await request(app.getHttpServer())
      .get('/cam-nang/quan-ly?embed=1')
      .expect(200);

    expect(response.text).toContain('class="embedded-manager"');
    expect(response.text).toContain('id="handbookList"');
    expect(response.text).toContain('id="submitButton"');
    expect(response.text).not.toContain('<h1>Quản lý cẩm nang điện tử</h1>');
    expect(response.text).not.toContain('data-site-navigation');
  });

  it('serves published handbook metadata from the local database service', async () => {
    const handbooks = [{ id: 1, title: 'Cẩm nang' }];
    testService.getHandbooks.mockResolvedValueOnce(handbooks);

    await request(app.getHttpServer())
      .get('/api/handbooks')
      .expect(200)
      .expect(handbooks);

    expect(testService.getHandbooks).toHaveBeenCalledWith(true);
  });

  it('serves English columns without falling back to Vietnamese metadata', async () => {
    testService.getHandbooks.mockResolvedValueOnce([
      {
        id: 2,
        title: 'Cẩm nang',
        title_en: null,
        description: 'Mô tả tiếng Việt',
        description_en: null,
        category: 'Du lịch',
        category_en: 'Travel',
      },
    ]);

    await request(app.getHttpServer())
      .get('/api/handbooks?lang=en')
      .expect(200)
      .expect([
        {
          id: 2,
          title: null,
          description: null,
          category: 'Travel',
          translationLanguage: 'en',
          untranslatedFields: ['title', 'description'],
        },
      ]);
  });

  it('stores uploaded PDF bytes and metadata through the database service', async () => {
    await request(app.getHttpServer())
      .post('/api/handbooks')
      .set('x-admin-request', '1')
      .field('title', 'Cẩm nang Nghệ An')
      .field('category', 'Du lịch')
      .field('title_en', 'Nghe An travel handbook')
      .field('category_en', 'Travel')
      .field('description', 'Hướng dẫn tham quan')
      .field('is_published', 'true')
      .attach('file', Buffer.from('%PDF-1.7\nPDF content'), {
        filename: 'cam-nang.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    expect(testService.createHandbook).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Cẩm nang Nghệ An',
        category: 'Du lịch',
        fileName: 'cam-nang.pdf',
        isPublished: true,
        fileData: Buffer.from('%PDF-1.7\nPDF content'),
      }),
    );
  });

  it('rejects a PDF upload with an invalid file signature', async () => {
    await request(app.getHttpServer())
      .post('/api/handbooks')
      .set('x-admin-request', '1')
      .field('title', 'Cẩm nang Nghệ An')
      .field('category', 'Du lịch')
      .field('is_published', 'true')
      .attach('file', Buffer.from('not a pdf'), {
        filename: 'cam-nang.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);

    expect(testService.createHandbook).not.toHaveBeenCalled();
  });

  it('keeps management routes unavailable in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer()).get('/api/handbooks/manage').expect(401);
  });

  it('rejects unauthenticated handbook writes in development', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer())
      .post('/api/handbooks')
      .set('x-admin-request', '1')
      .field('title', 'Cẩm nang Nghệ An')
      .field('category', 'Du lịch')
      .field('is_published', 'true')
      .attach('file', Buffer.from('%PDF-1.7\nPDF content'), {
        filename: 'cam-nang.pdf',
        contentType: 'application/pdf',
      })
      .expect(401);
    expect(testService.createHandbook).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated visitors away from handbook management', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get('/cam-nang/quan-ly')
      .expect(302)
      .expect('location', '/admin/login');
  });

  it('renders shared admin navigation on handbook management', async () => {
    await request(app.getHttpServer())
      .get('/cam-nang/quan-ly')
      .expect(200)
      .expect(/data-site-navigation/)
      .expect(/class="admin-explore-menu"/)
      .expect((response) => {
        const navigation = response.text.match(
          /<nav class="main-nav"[^>]*>([\s\S]*?)<\/nav>/,
        )?.[1];
        expect(navigation).toBeDefined();
        expect(navigation).not.toContain('href="/cam-nang/quan-ly"');
        expect(navigation).not.toContain('href="/media"');
      })
      .expect(/id="adminLogoutButton"/);
  });

  it('lets admins read published handbooks and their files', async () => {
    testService.getHandbookFile.mockResolvedValueOnce({
      file_name: 'guide.pdf',
      file_data: Buffer.from('%PDF-1.4'),
    });

    await request(app.getHttpServer())
      .get('/api/handbooks')
      .expect(200)
      .expect([]);
    await request(app.getHttpServer())
      .get('/api/handbooks/4/file')
      .expect(200)
      .expect('Content-Type', /application\/pdf/u);

    expect(testService.getHandbooks).toHaveBeenCalledWith(true);
    expect(testService.getHandbookFile).toHaveBeenCalledWith(4, true);
  });

  it('allows anonymous visitors to read only published handbooks and files', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    testService.getHandbooks.mockResolvedValueOnce([{ id: 2, title: 'Guide' }]);
    testService.getHandbookFile.mockResolvedValueOnce({
      file_name: 'guide.pdf',
      file_data: Buffer.from('%PDF-1.4'),
    });

    await request(app.getHttpServer())
      .get('/api/handbooks')
      .expect(200)
      .expect([{ id: 2, title: 'Guide' }]);
    await request(app.getHttpServer())
      .get('/api/handbooks/2/file')
      .expect(200)
      .expect('Content-Type', /application\/pdf/u);
    expect(testService.getHandbooks).toHaveBeenCalledWith(true);
    expect(testService.getHandbookFile).toHaveBeenCalledWith(2, true);
  });
});
