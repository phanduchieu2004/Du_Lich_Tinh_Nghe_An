import { Test, TestingModule } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configureViews } from './../src/configure-views.js';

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

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Content-Type', /html/)
      .expect(/Atlas — Bản đồ du lịch Nghệ An/)
      .expect(/Khu vực Quê Nội - Làng Sen/)
      .expect(/18\.681500, 105\.566200/)
      .expect(/Khu vực Ao Sen/)
      .expect(/18\.681300, 105\.566500/)
      .expect(/Hiện vật tại đây/)
      .expect(/Bộ phản gỗ cụ Phó Bảng tiếp khách/)
      .expect(/18\.681620, 105\.566310/)
      .expect(/Khung cửi dệt vải của thân mẫu Hoàng Thị Loan/)
      .expect(/3D \(mo_hinh_3d\)/)
      .expect(/Phiên dữ liệu \(version_data\)/)
      .expect(/version_data: 1/)
      .expect(/level === 'artifact'/)
      .expect(/Xem hiện vật \(\$\{activePlaceArtifacts\.length\}\)/)
      .expect(/showArtifactLayer\(activePlaceArtifacts\)/)
      .expect(/Xem thông tin hiện vật/)
      .expect(/showArtifactDetails\(index, activePlaceIndex\)/)
      .expect(/artifactLayerToggle/)
      .expect(/areaLayerToggle/)
      .expect(/pointLayerToggle/)
      .expect(/boundaryLayerToggle/)
      .expect(/Quay lại/)
      .expect(/Giá trị văn hóa/)
      .expect(/Xem chi tiết/)
      .expect(/aria-modal="true"/)
      .expect(/Ranh giới/)
      .expect(/L\.polygon/)
      .expect(/ranh-gioi-nghe-an\.geojson/)
      .expect(/color: '#dc2626'/)
      .expect(/fill: false/)
      .expect(/Toàn Nghệ An/)
      .expect(/level: 'zone'/)
      .expect(/level: 'sub-zone'/)
      .expect(/map-pin \$\{isArea \? 'area' : isArtifact \? 'artifact' : 'point'\}/)
      .expect(/html: `<div class="map-cluster"><strong>\$\{zonePlaces\.length\}<\/strong><\/div>`/)
      .expect(/iconSize: \[38, 38\]/)
      .expect(/overviewMarker\.openPopup\(\)/)
      .expect(/Điểm du lịch/)
      .expect((response) => {
        expect(response.text).not.toContain('Hà Nội');
        expect(response.text).not.toContain('Hội An');
        expect(response.text).not.toContain("overviewMarker.on('click'");
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
