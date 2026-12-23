import { Test, TestingModule } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../src/ung-dung.mo-dun.js';
import { configureViews } from '../src/cau-hinh-giao-dien.js';

describe('AppController (e2e)', () => {
  let app: NestExpressApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureViews(app);
    await app.init();
  });

  it('/ban-do (GET)', () => {
    return request(app.getHttpServer())
      .get('/ban-do')
      .expect(200)
      .expect('Content-Type', /html/)
      .expect(/Du lịch Nghệ An — Bản đồ du lịch/)
      .expect(/id="searchForm"/)
      .expect(/id="mapMobileMenuToggle"/)
      .expect(/id="map"/)
      .expect(/id="itineraryPlanner"/)
      .expect(/id="mapLayerToggles"/)
      .expect(/id="boundaryLayerToggle"/)
      .expect(/src="\/js\/ban-do.js"/)
      .expect(/id="backToTopButton"/);
  });

  afterEach(async () => {
    await app.close();
  });
});
