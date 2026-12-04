import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppController } from './app.controller.js';
import { UserAuthService } from './user-auth/user-auth.service.js';
import { AdminAuthService } from './admin/admin-auth.service.js';
import { configureViews } from './configure-views.js';

describe('AppController access', () => {
  let app: INestApplication;
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue(null),
  };
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue(null),
  };

  beforeEach(async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: UserAuthService, useValue: userAuthService },
        { provide: AdminAuthService, useValue: adminAuthService },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureViews(app as NestExpressApplication);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('allows anonymous visitors to open the public tourism pages', async () => {
    for (const path of [
      '/',
      '/ban-do',
      '/kham-pha',
      '/bat-dau-hanh-trinh',
      '/le-hoi',
      '/mua-tham-quan',
      '/mua-tham-quan/1',
      '/vr360',
      '/vr360/integrated',
      '/chi-tiet/1',
      '/chuc-nang',
    ]) {
      await request(app.getHttpServer()).get(path).expect(200);
    }
  });

  it('keeps the existing 360 viewer and exposes the integrated tour catalogue', async () => {
    const existingViewer = await request(app.getHttpServer())
      .get('/vr360')
      .expect(200);
    expect(existingViewer.text).toContain('id="viewer-container"');
    expect(existingViewer.text).toContain('href="/vr360/integrated"');

    const integratedViewer = await request(app.getHttpServer())
      .get('/vr360/integrated')
      .expect(200);
    expect(integratedViewer.text).toContain('id="vr360Mount"');
    expect(integratedViewer.text).toContain(
      '<script src="/js/vr360-du-lich.js" defer></script>',
    );
  });

  it('uses the saved Nghệ An logo in the shared navigation and map header', async () => {
    const homePage = await request(app.getHttpServer()).get('/').expect(200);
    expect(homePage.text).toContain(
      'src="/images/logo-nghe-an.png"',
    );

    const mapPage = await request(app.getHttpServer()).get('/ban-do').expect(200);
    expect(mapPage.text).toContain(
      'class="map-brand-logo" src="/images/logo-nghe-an.png"',
    );
  });

  it('shows panorama editing controls only to an admin on home and explore pages', async () => {
    const publicHome = await request(app.getHttpServer())
      .get('/')
      .expect(200);
    expect(publicHome.text).not.toContain('id="editDestinationPanorama"');

    const publicPage = await request(app.getHttpServer())
      .get('/kham-pha')
      .expect(200);
    expect(publicPage.text).not.toContain('id="editDestinationPanorama"');

    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    const adminHome = await request(app.getHttpServer()).get('/').expect(200);
    expect(adminHome.text).toContain('id="editDestinationPanorama"');
    expect(adminHome.text).toContain('id="destinationPanoramaAvailable"');
    expect(adminHome.text).toContain(
      '<script type="module" src="/js/kham-pha-panorama.js"></script>',
    );

    const adminPage = await request(app.getHttpServer())
      .get('/kham-pha')
      .expect(200);
    expect(adminPage.text).toContain('id="editDestinationPanorama"');
    expect(adminPage.text).toContain('id="destinationPanoramaAvailable"');
    expect(adminPage.text).toContain('id="destinationPanoramaSelected"');
    expect(adminPage.text).toContain('id="saveDestinationPanoramas"');
  });

  it('adds a Web App launcher to the homepage menu only', async () => {
    const homePage = await request(app.getHttpServer()).get('/').expect(200);
    const webAppUrl =
      process.env.PWA_APP_URL?.trim() ||
      (process.env.NODE_ENV === 'production'
        ? '/app/'
        : 'http://127.0.0.1:5173/');

    expect(homePage.text).toContain('class="nav-link web-app-link"');
    expect(homePage.text).toContain(`href="${webAppUrl}"`);
    expect(homePage.text).toContain('target="_blank" rel="noopener noreferrer"');

    const explorePage = await request(app.getHttpServer())
      .get('/kham-pha?section=destinations')
      .expect(200);
    expect(explorePage.text).not.toContain('web-app-link');
  });

  it('shows public user functions without exposing account-only actions to guests', async () => {
    const response = await request(app.getHttpServer())
      .get('/chuc-nang')
      .expect(200);

    expect(response.text).toContain('href="/kham-pha?section=destinations"');
    expect(response.text).toContain('href="/ban-do"');
    expect(response.text).toContain('href="/vr360"');
    expect(response.text).not.toContain('Vị trí của tôi');
  });

  it('uses the shared navigation across non-map portal pages', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
    });

    for (const path of [
      '/',
      '/bat-dau-hanh-trinh',
      '/kham-pha',
      '/le-hoi',
      '/mua-tham-quan',
      '/mua-tham-quan/44',
      '/vr360',
      '/chi-tiet/44',
      '/chuc-nang',
      '/docs',
    ]) {
      await request(app.getHttpServer())
        .get(path)
        .expect(200)
        .expect(/data-site-navigation/)
        .expect(/class="header-map"/)
        .expect(/id="mobileMenuToggle"/);
    }
  });

  it('uses the shared navigation routes on detail pages', async () => {
    const response = await request(app.getHttpServer())
      .get('/chi-tiet/44')
      .expect(200);

    expect(response.text).toContain(
      'class="site-header atlas-navigation template-navigation scrolled" id="navbar"',
    );
    expect(response.text).toContain('href="/kham-pha?section=services"');
    expect(response.text).toContain('href="/bat-dau-hanh-trinh"');
    expect(response.text).toContain('href="/vr360"');
    expect(response.text).toContain('class="font-body detail-page"');
    expect(response.text).toContain('id="detailImage"');
    expect(response.text).toContain('/css/trangchu-template.css');
  });

  it('uses the shared public menu on the destination page', async () => {
    const response = await request(app.getHttpServer())
      .get('/kham-pha?section=destinations')
      .expect(200);

    expect(response.text).toContain(
      'class="site-header atlas-navigation template-navigation" id="navbar"',
    );
    expect(response.text).toContain('href="/kham-pha?section=destinations"');
    expect(response.text).toContain('href="/bat-dau-hanh-trinh"');
    expect(response.text).toContain('/css/trangchu-template.css');
    expect(response.text).toContain('id="mainNav"');
    expect(response.text).toContain('href="/le-hoi"');
    expect(response.text).toContain('<h2>Khám phá theo cách của bạn</h2>');
    expect(response.text).toContain(
      'class="destination-category-list" data-feed="destinations"',
    );
    expect(response.text).toContain('id="destinationPanoramaBackground"');
    expect(response.text).toContain(
      '<script type="module" src="/js/kham-pha-panorama.js"></script>',
    );
    expect(response.text).not.toContain('destination-hero-visual');
  });

  it('renders the database-backed journey planner page', async () => {
    const response = await request(app.getHttpServer())
      .get('/bat-dau-hanh-trinh')
      .expect(200);

    expect(response.text).toContain('id="journeyPlaces"');
    expect(response.text).toContain('id="journeyStops"');
    expect(response.text).toContain('href="/bat-dau-hanh-trinh" aria-current="page"');
    expect(response.text).toContain(
      '<script src="/js/bat-dau-hanh-trinh.js"></script>',
    );
    expect(response.text).toContain(
      'href="/css/bat-dau-hanh-trinh.css"',
    );
  });

  it('renders the festival page with the shared catalogue interactions', async () => {
    for (const path of ['/le-hoi', '/kham-pha?section=events']) {
      const response = await request(app.getHttpServer()).get(path).expect(200);

      expect(response.text).toContain('data-festival-page="true"');
      expect(response.text).toContain('data-initial-section="events"');
      expect(response.text).toContain('id="festivalCatalogList"');
      expect(response.text).toContain('data-state-for="le-hoi"');
      expect(response.text).toContain('data-state-for="su-kien"');
      expect(response.text).toContain('id="destinationCommentsDialog"');
      expect(response.text).not.toContain('id="eventMonths"');
      expect(response.text).not.toContain('data-panel="destinations"');
    }
  });

  it('renders public seasonal recommendations and their detail pages', async () => {
    const listPage = await request(app.getHttpServer())
      .get('/mua-tham-quan')
      .expect(200);
    expect(listPage.text).toContain('id="bestTimeCards"');
    expect(listPage.text).toContain(
      'href="/mua-tham-quan" aria-current="page"',
    );
    expect(listPage.text).toContain('src="/js/mua-tham-quan.js"');

    const detailPage = await request(app.getHttpServer())
      .get('/mua-tham-quan/854')
      .expect(200);
    expect(detailPage.text).toContain('data-place-id="854"');
    expect(detailPage.text).toContain('id="bestTimeIntroductionSection"');
    expect(detailPage.text).toContain('id="bestTimeDescriptionSection"');
    expect(detailPage.text).toContain('id="bestTimeDestinationSection"');
    expect(detailPage.text).toContain('id="bestTimeDestinationSections"');
    expect(detailPage.text).toContain('id="bestTimePhotoSpots"');
    expect(detailPage.text).toContain('id="bestTimeActivities"');
    expect(detailPage.text).toContain('id="bestTimeWeather"');
    expect(detailPage.text).toContain('id="bestTimeDirectionsButton"');
    expect(detailPage.text).toContain('id="bestTimeDirectionsMap"');
    expect(detailPage.text).toContain('id="bestTimeMapLink"');
    expect(detailPage.text).not.toContain('bestTimeGallerySection');
    expect(detailPage.text).not.toContain('bestTimeFullDetailLink');
    expect(detailPage.text).toContain(
      'src="/js/mua-tham-quan-chi-tiet.js"',
    );
  });

  it('renders the tourism homepage with working discovery routes and data slots', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
    });

    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect(/action="\/kham-pha"/)
      .expect(/id="featuredDestinations"/)
      .expect(/id="homeEvents"/)
      .expect(/id="homeMedia"/)
      .expect(/data-carousel-target="featuredDestinations"/)
      .expect(/data-carousel-target="homeEvents"/)
      .expect(/class="home-data-grid home-carousel-track"/)
      .expect(/class="home-events-grid home-carousel-track"/)
      .expect(
        /<header class="site-header atlas-navigation template-navigation" id="navbar"/,
      )
      .expect(
        /class="nav-link" href="#appointments"[^>]*>Tour &amp; dịch vụ<\/a>\s*<a class="nav-link" href="#services"[^>]*>Điểm đến<\/a>\s*<a class="nav-link" href="\/mua-tham-quan">Mùa tham quan<\/a>\s*<a class="nav-link journey-start-link" href="\/bat-dau-hanh-trinh"[^>]*>Bắt đầu hành trình<\/a>\s*<a class="nav-link" href="#departments"[^>]*>Sự kiện<\/a>\s*<a class="nav-link" href="#blog"[^>]*>Thư viện<\/a>\s*<a class="nav-link" href="#journey"[^>]*>VR 360°<\/a>/,
      )
      .expect(/class="header-map" href="#journey"/)
      .expect(/id="journey-steps"/)
      .expect(/href="\/bat-dau-hanh-trinh" class="btn-primary text-base py-3.5 px-8"/)
      .expect((response) =>
        expect(response.text).not.toMatch(
          /class="nav-link"[^>]*>Các chức năng<\/a>/,
        ),
      )
      .expect(/id="journey"/)
      .expect(/src="\/api\/public\/destinations\/4316\/image"/)
      .expect(/src="\/images\/tourism\/kim-lien-village\.svg"/)
      .expect(/<a class="value-card" href="\/ban-do"/)
      .expect(
        /<a class="value-card" href="#tourismAssistantLauncher" data-open-tourism-assistant/,
      )
      .expect(/<a class="value-card" href="\/kham-pha\?section=services"/)
      .expect(/<a class="value-card" href="\/vr360"/)
      .expect(/href="\/ban-do"/)
      .expect(/href="\/vr360"/);
  });

  it('initializes the shared API URL helper before page data scripts run', async () => {
    userAuthService.getUserForRequest.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
    });

    for (const [path, pageScript] of [
      ['/', '<script type="module" src="/js/trangchu.js"></script>'],
      ['/kham-pha', '<script src="/js/kham-pha.js"></script>'],
      ['/chi-tiet/44', '<script src="/js/chi-tiet.js"></script>'],
    ]) {
      const response = await request(app.getHttpServer()).get(path).expect(200);
      const languageScript = '<script src="/js/site-language.js"></script>';
      expect(response.text.indexOf(languageScript)).toBeGreaterThanOrEqual(0);
      expect(response.text.indexOf(pageScript)).toBeGreaterThanOrEqual(0);
      expect(response.text.indexOf(languageScript)).toBeLessThan(
        response.text.indexOf(pageScript),
      );
    }
  });

  it('allows admins to open the destination, events, services, library, and VR pages', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    for (const path of [
      '/',
      '/kham-pha?section=destinations',
      '/kham-pha?section=events',
      '/le-hoi',
      '/kham-pha?section=services',
      '/kham-pha?section=media',
      '/vr360',
    ]) {
      await request(app.getHttpServer())
        .get(path)
        .expect(200)
        .expect(/data-site-navigation/)
        .expect(/class="admin-explore-menu"/)
        .expect(/class="header-map"/);
    }
  });

  it('allows an admin to open the map page', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/ban-do')
      .expect(200)
      .expect(/id="map"/)
      .expect(/class="map-search-toolbar"/)
      .expect((response) => {
        expect(response.text).not.toContain('data-site-navigation');
        expect(response.text).toContain('id="searchForm"');
        expect(response.text).toContain('class="map-brand"');
        expect(response.text.indexOf('id="locateButton"')).toBeLessThan(
          response.text.indexOf('id="searchForm"'),
        );
        expect(response.text).toContain('href="/kham-pha"');
        expect(response.text).toContain('id="siteLanguageSwitcher"');
        expect(response.text).toContain('id="adminLogoutButton"');
        expect(response.text).not.toContain('id="mainNav"');
      })
      .expect(/Đăng xuất/);
  });

  it('allows an admin session to open a place detail page', async () => {
    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });

    await request(app.getHttpServer())
      .get('/chi-tiet/44?portal=admin')
      .expect(200)
      .expect(/data-place-id="44"/)
      .expect(/template-navigation scrolled/)
      .expect(/class="admin-explore-menu"/)
      .expect(/id="adminLogoutButton"/)
      .expect(/data-site-navigation/);
  });

  it('sends an expired admin detail link to the admin login page', async () => {
    await request(app.getHttpServer())
      .get('/chi-tiet/44?portal=admin')
      .expect(302)
      .expect('location', '/admin/login');
  });
});
