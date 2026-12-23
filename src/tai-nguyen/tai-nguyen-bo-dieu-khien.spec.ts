import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TaiNguyenController } from './tai-nguyen-bo-dieu-khien.js';
import { CsdlVhttdlService } from './dich-vu/csdl-vhttdl-dich-vu.js';
import { BilingualContentService } from '../ngon-ngu/ngon-ngu-dich-vu.js';

describe('TaiNguyenController public data', () => {
  let app: INestApplication;
  const records = [{ id: 1, tenDiem: 'Làng Sen' }];
  const csdlService = {
    getTourismPlaces: vi.fn().mockResolvedValue(records),
  };
  const bilingualContent = {
    localizeRecords: vi.fn(async (_source: string, data: typeof records) => data),
  };
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TaiNguyenController],
      providers: [
        { provide: CsdlVhttdlService, useValue: csdlService },
        { provide: BilingualContentService, useValue: bilingualContent },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.clearAllMocks();
  });

  it('allows anonymous visitors to read tourism data', async () => {
    await request(app.getHttpServer())
      .get('/api/tai-nguyen/diem-du-lich')
      .expect(200)
      .expect(records);
    expect(csdlService.getTourismPlaces).toHaveBeenCalledOnce();
  });

  it('passes the Lao locale to database-backed tourism content', async () => {
    await request(app.getHttpServer())
      .get('/api/tai-nguyen/diem-du-lich?lang=lo')
      .expect(200);

    expect(bilingualContent.localizeRecords).toHaveBeenCalledWith(
      'diem-du-lich',
      records,
      'lo',
      ['tenDiem', 'tenXaPhuong', 'moTa'],
    );
  });
});
