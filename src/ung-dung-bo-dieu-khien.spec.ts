import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppController } from './ung-dung.bo-dieu-khien.js';
import { UserAuthService } from './user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import { AdminAuthService } from './admin/quan-tri-xac-thuc-dich-vu.js';
import { AreaManagerService } from './admin/khu-vuc-quan-ly-dich-vu.js';
import { configureViews } from './cau-hinh-giao-dien.js';

describe('AppController access', () => {
  let app: INestApplication;
  const userAuthService = {
    getUserForRequest: vi.fn().mockResolvedValue(null),
  };
  const adminAuthService = {
    getAdminForRequest: vi.fn().mockResolvedValue(null),
  };
  const areaManagerService = {
    getManagerForRequest: vi.fn().mockResolvedValue(null),
    requirePlaceAccess: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    userAuthService.getUserForRequest.mockResolvedValue(null);
    adminAuthService.getAdminForRequest.mockResolvedValue(null);
    areaManagerService.getManagerForRequest.mockResolvedValue(null);
    areaManagerService.requirePlaceAccess.mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: UserAuthService, useValue: userAuthService },
        { provide: AdminAuthService, useValue: adminAuthService },
        { provide: AreaManagerService, useValue: areaManagerService },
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
      const response = await request(app.getHttpServer()).get(path).expect(200);
      expect(response.text.match(/id="backToTopButton"/g)).toHaveLength(1);
      expect(response.text).toContain('aria-label="Về đầu trang"');
    }
  });

  it('renders user navigation links directly instead of an Explore dropdown', async () => {
    for (const path of [
      '/',
      '/kham-pha?section=destinations',
      '/mua-tham-quan',
      '/chi-tiet/1',
      '/vr360',
    ]) {
      const response = await request(app.getHttpServer())
        .get(path)
        .expect(200);
      const navigation = response.text.match(
        /<nav class="main-nav user-navigation"[^>]*>([\s\S]*?)<\/nav>/,
      )?.[1];
      expect(navigation).toBeDefined();
      expect(navigation).not.toContain('<details class="admin-explore-menu"');
      expect(navigation).toContain('>Điểm đến</a>');
      expect(navigation).toContain('>Mùa tham quan</a>');
      expect(navigation).toContain('>Bắt đầu hành trình</a>');
      expect(navigation).toContain('>Sự kiện</a>');
      expect(navigation).toContain('>Tour &amp; dịch vụ</a>');
      expect(navigation).toContain('>Thư viện</a>');
      expect(navigation).toContain('>VR 360°</a>');
    }
  });

  it('keeps area manager navigation on Explore pages and their details', async () => {
    areaManagerService.getManagerForRequest.mockResolvedValue({
      id: 8,
      email: 'manager@example.com',
      regionId: 3,
      regionName: 'Khu vực mẫu',
      regionCode: 'AREA-03',
      isActive: true,
      position: 'region_manager',
      parentManagerId: null,
      permissions: [
        'areas',
        'places',
        'content',
        'artifacts',
        'amenities',
        'figures',
        'media',
      ],
    });

    for (const path of [
      '/kham-pha?section=destinations',
      '/mua-tham-quan',
      '/mua-tham-quan/44',
      '/bat-dau-hanh-trinh',
      '/le-hoi',
      '/vr360',
      '/chi-tiet/44',
    ]) {
      const response = await request(app.getHttpServer())
        .get(path)
        .expect(200);
      expect(response.text).toContain('data-account-role="area-manager"');
      expect(response.text).toContain('data-manager-nav-tab="areas"');
      expect(response.text).toContain('data-manager-nav-tab="places"');
      expect(response.text).toContain('class="admin-explore-menu"');
    }
  });

  it('requires an area-manager session and assigned-area access for manager detail links', async () => {
    await request(app.getHttpServer())
      .get('/chi-tiet/44?portal=area-manager')
      .expect(302)
      .expect('location', '/khu-vuc/dang-nhap');

    areaManagerService.getManagerForRequest.mockResolvedValue({
      id: 8,
      email: 'manager@example.com',
      regionId: 3,
      regionName: 'Khu vực mẫu',
      regionCode: 'AREA-03',
      isActive: true,
      position: 'region_manager',
      parentManagerId: null,
      permissions: ['places'],
    });

    await request(app.getHttpServer())
      .get('/chi-tiet/44?portal=area-manager')
      .expect(200)
      .expect(/data-account-role="area-manager"/);

    expect(areaManagerService.requirePlaceAccess).toHaveBeenCalledWith(
      expect.any(Object),
      44,
    );
  });

  it('renders the test VR360 viewer and gates its editor controls to admins', async () => {
    const publicViewer = await request(app.getHttpServer())
      .get('/vr360')
      .expect(200);
    expect(publicViewer.text).toContain(
      'class="vr-mobile-back page-back-arrow" href="/"',
    );
    expect(publicViewer.text).toContain('id="viewer-container"');
    expect(publicViewer.text).toContain('id="btnZoomIn"');
    expect(publicViewer.text).toContain('/api/v1/vr360/tours?lang=');
    expect(publicViewer.text).toContain(
      'vr360Tours = hasSceneScope ? matchingTours : catalog.tours;',
    );
    expect(publicViewer.text).toContain(
      "if (targetId) detailParams.set('targetId', targetId);",
    );
    expect(publicViewer.text).not.toContain('id="btnAddHotspot"');

    const integratedViewer = await request(app.getHttpServer())
      .get('/vr360/integrated')
      .expect(200);
    expect(integratedViewer.text).toContain('id="vr360Mount"');
    expect(integratedViewer.text).toContain(
      '<script src="/js/vr360-du-lich.js" defer></script>',
    );

    adminAuthService.getAdminForRequest.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
    });
    const adminViewer = await request(app.getHttpServer())
      .get('/vr360')
      .expect(200);
    expect(adminViewer.text).toContain('id="btnAddHotspot"');
    expect(adminViewer.text).toContain('id="btnEditScene"');
    expect(adminViewer.text).toContain('const IS_ADMIN = true;');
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

  it('marks untranslated homepage, map, and admin labels for database translation', async () => {
    const homePage = await request(app.getHttpServer()).get('/').expect(200);
    expect(homePage.text).toContain('data-site-i18n="home.search.title"');
    expect(homePage.text).toContain('data-site-i18n="home.about.tagline"');
    expect(homePage.text).toContain('data-site-i18n="home.tools.title"');

    const mapPage = await request(app.getHttpServer())
      .get('/ban-do')
      .expect(200);
    expect(mapPage.text).toContain('data-site-i18n="map.my-location"');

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
    expect(adminHome.text).toContain('data-media-tab="image"');
    expect(adminHome.text).toContain('data-media-tab="image360"');
    expect(adminHome.text).toContain('data-media-tab="video"');
    expect(adminHome.text).toContain('id="backgroundVideoPreviewPlayer"');
    expect(adminHome.text).toContain(
      '<script type="module" src="/js/kham-pha-toan-canh.js"></script>',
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
    expect(response.text).toContain('data-function-view-tab="public"');
    expect(response.text).toContain('data-function-view-tab="account"');
    expect(response.text).toContain('data-function-view-tab="all"');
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
    expect(response.text).toContain(
      'href="/bat-dau-hanh-trinh?group=services#journeyBuilder"',
    );
    expect(response.text).toContain('href="/bat-dau-hanh-trinh"');
    expect(response.text).toContain('href="/vr360"');
    expect(response.text).toContain('class="font-body detail-page"');
    expect(response.text).not.toContain('detail-source-label');
    expect(response.text).not.toContain('id="sourceLabel"');
    expect(response.text).toContain('id="detailImage"');
    expect(response.text).toMatch(
      /class="detail-cover">[\s\S]*id="backButton"[\s\S]*id="detailImage"/,
    );
    expect(response.text).toContain('id="backToTopButton"');
    expect(response.text).toContain('class="detail-actions detail-actions-row"');
    expect(response.text).toMatch(
      /class="detail-summary-card">[\s\S]*id="detailAddJourneyButton"/,
    );
    expect(response.text).toContain('Thêm vào hành trình');
    expect(response.text).toContain('/css/trang-chu-mau.css');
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
    expect(response.text).toContain('/css/trang-chu-mau.css');
    expect(response.text).toContain('id="mainNav"');
    expect(response.text).toContain('href="/le-hoi"');
    expect(response.text).toContain('<h2>Khám phá theo cách của bạn</h2>');
    expect(response.text).toContain(
      'class="destination-category-list" data-feed="destinations"',
    );
    expect(response.text).toContain('id="destinationPinnedToggle"');
    expect(response.text).toContain('aria-expanded="false"');
    expect(response.text).toContain('id="destinationPinnedGrid" hidden');
    expect(response.text).toContain(
      'data-destination-view-tab="unvisited"',
    );
    expect(response.text).toContain(
      'data-destination-view-tab="visited"',
    );
    expect(response.text).toContain('data-destination-view-tab="all"');
    expect(response.text).toContain('id="destinationPanoramaBackground"');
    expect(response.text).toContain(
      '<script type="module" src="/js/kham-pha-toan-canh.js"></script>',
    );
    expect(response.text).not.toContain('destination-hero-visual');
  });

  it('renders the database-backed journey planner page', async () => {
    const response = await request(app.getHttpServer())
      .get('/bat-dau-hanh-trinh')
      .expect(200);

    expect(response.text).toContain('id="journeyPlaces"');
    expect(response.text).toContain('id="journeyStops"');
    expect(response.text).toContain('data-group="later"');
    expect(response.text).not.toContain('data-group="visited"');
    expect(response.text).toContain('data-journey-view-tab="unvisited"');
    expect(response.text).toContain('data-journey-view-tab="visited"');
    expect(response.text).toContain('data-journey-view-tab="all"');
    expect(response.text.indexOf('data-journey-view-tab="unvisited"')).toBeLessThan(
      response.text.indexOf('data-journey-view-tab="visited"'),
    );
    expect(response.text.indexOf('data-journey-view-tab="visited"')).toBeLessThan(
      response.text.indexOf('data-journey-view-tab="all"'),
    );
    expect(response.text).toContain('id="travelHistoryList"');
    expect(response.text).toContain('id="travelVisitDialog"');
    expect(response.text).toContain('id="travelVisitDialogContent"');
    expect(response.text).toContain('id="journeyDestinationCommentsDialog"');
    expect(response.text).not.toContain('data-user-history-link');
    expect(response.text).toContain(
      '<script src="/js/diem-den-tuong-tac-tien-ich.js"></script>',
    );
    expect(response.text).toContain(
      '<script type="module" src="/js/bat-dau-hanh-trinh.js"></script>',
    );
    expect(response.text).toContain(
      '<script src="/js/nguoi-dung-du-lich-lich-su.js"></script>',
    );
    expect(response.text).toContain('href="/bat-dau-hanh-trinh" aria-current="page"');
    expect(response.text).not.toContain(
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
      expect(response.text).toContain('id="destinationPinnedToggle"');
      expect(response.text).toContain('id="destinationPinnedGrid" hidden');
      expect(response.text).not.toContain('id="eventMonths"');
      expect(response.text).not.toContain('data-panel="destinations"');
    }
  });

  it('renders public seasonal recommendations and their detail pages', async () => {
    const listPage = await request(app.getHttpServer())
      .get('/mua-tham-quan')
      .expect(200);
    expect(listPage.text).toContain('id="bestTimeCards"');
    expect(listPage.text).toContain('data-season-choice="spring"');
    expect(listPage.text).toContain('data-season-choice="festivals"');
    expect(listPage.text).toContain('id="bestTimeSeasonPanel"');
    expect(listPage.text).toContain('id="bestTimeGuideFestivalTitle"');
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
    expect(detailPage.text).toContain(
      'id="bestTimeBackLink" class="page-back-arrow"',
    );
    expect(detailPage.text).toContain('aria-label="Mùa tham quan"');
    expect(detailPage.text).toContain('id="bestTimeStorySection"');
    expect(detailPage.text).toContain('id="bestTimeGallerySection"');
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
      .expect(/id="journeyDestinationCommentsDialog"/)
      .expect(
        /<script src="\/js\/diem-den-tuong-tac-tien-ich.js"><\/script>/,
      )
      .expect(/id="homeEvents"/)
      .expect(/id="homeMedia"/)
      .expect(/class="hero-badge/)
      .expect(/home-search-label/)
      .expect(/id="tripSearchForm"/)
      .expect(/aria-label="Chủ đề khám phá"/)
      .expect(/aria-label="Gợi ý tìm kiếm"/)
      .expect(/data-query="Làng Sen" data-section="events"/)
      .expect(/Không gian 360°/)
      .expect(/Tư liệu &amp; Hiện vật/)
      .expect(/Thuyết minh số/)
      .expect(/Đánh thức di sản xứ Nghệ/)
      .expect(/Chạm từng bước chân số/)
      .expect(/sóng biếc Cửa Lò/)
      .expect(/Khám phá bản đồ số/)
      .expect((response) =>
        expect(response.text).not.toContain('id="scroll-top"'),
      )
      .expect(/href="\/vr360"[^>]*>[\s\S]*Thư viện số 360°/)
      .expect((response) =>
        expect(response.text).not.toContain('id="heroSlides"'),
      )
      .expect((response) =>
        expect(response.text).not.toContain('hero-floating-card'),
      )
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
      .expect(/class="card-medical journey-step-card text-center" data-step="01"/)
      .expect(/data-step="02"/)
      .expect(/data-step="03"/)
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
      .expect(
        /<a class="value-card" href="\/bat-dau-hanh-trinh\?group=services#journeyBuilder"/,
      )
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
      ['/', '<script type="module" src="/js/trang-chu.js"></script>'],
      [
        '/kham-pha',
        '<script type="module" src="/js/kham-pha.js"></script>',
      ],
      ['/chi-tiet/44', '<script src="/js/chi-tiet.js"></script>'],
    ]) {
      const response = await request(app.getHttpServer()).get(path).expect(200);
      const languageScript = '<script src="/js/trang-ngon-ngu.js"></script>';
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
      '/bat-dau-hanh-trinh?group=services',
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
