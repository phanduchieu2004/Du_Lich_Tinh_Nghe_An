import { Controller, Get, Query } from '@nestjs/common';
import { CsdlVhttdlService } from './dich-vu/csdl-vhttdl.service.js';
import {
  BilingualContentService,
  parseSiteLanguage,
} from '../ngon-ngu/ngon-ngu.service.js';
import type { ApiRecord } from './dich-vu/response-validation.js';

@Controller('api/tai-nguyen')
export class TaiNguyenController {
  constructor(
    private readonly csdl: CsdlVhttdlService,
    private readonly bilingualContent: BilingualContentService,
  ) {}

  @Get('diem-du-lich')
  getTourismPlaces(@Query('lang') lang?: string) {
    return this.localizeList(
      'diem-du-lich',
      this.csdl.getTourismPlaces(),
      ['tenDiem', 'tenXaPhuong', 'moTa'],
      lang,
    );
  }

  @Get('le-hoi')
  getTraditionalFestivals(@Query('lang') lang?: string) {
    return this.localizeList(
      'le-hoi',
      this.csdl.getTraditionalFestivals(),
      ['tenLeHoi', 'tenXaPhuong', 'diaDiem', 'quyMo', 'noiDungChinh'],
      lang,
    );
  }

  @Get('su-kien')
  getCulturalEvents(@Query('lang') lang?: string) {
    return this.localizeList(
      'su-kien',
      this.csdl.getCulturalEvents(),
      ['tenSuKien', 'tenXaPhuong', 'diaDiem', 'noiDung', 'donViQuanLy'],
      lang,
    );
  }

  @Get('cong-tac-gia-dinh')
  getFamilyCultureReport(@Query('lang') lang?: string) {
    return this.localizeOne(
      'cong-tac-gia-dinh',
      this.csdl.getFamilyCultureReport(),
      [],
      lang,
    );
  }

  @Get('the-thao-dan-toc')
  getTraditionalSports(@Query('lang') lang?: string) {
    return this.localizeList(
      'the-thao-dan-toc',
      this.csdl.getTraditionalSports(),
      [
        'tenMonTheThao',
        'tenXaPhuong',
        'tenHinhThuc',
        'nguonGoc',
        'giaiTruyenThong',
      ],
      lang,
    );
  }

  @Get('giai-the-thao')
  getPublicSportsCompetitions(@Query('lang') lang?: string) {
    return this.localizeList(
      'giai-the-thao',
      this.csdl.getPublicSportsCompetitions(),
      ['tenGiai', 'tenXaPhuong', 'tenMonTheThao', 'diaDiem'],
      lang,
    );
  }

  @Get('the-thao-thanh-tich')
  getEliteSportsReport(@Query('lang') lang?: string) {
    return this.localizeOne(
      'the-thao-thanh-tich',
      this.csdl.getEliteSportsReport(),
      [],
      lang,
    );
  }

  @Get('tong-hop')
  getIndustrySummary(@Query('lang') lang?: string) {
    return this.localizeList(
      'tong-hop',
      this.csdl.getIndustrySummary(),
      ['phanLoai', 'tenDiem', 'diaChi', 'moTa'],
      lang,
    );
  }

  @Get('tour')
  getOfficialTours() {
    return [];
  }

  @Get('doanh-nghiep-lu-hanh')
  getTravelCompanies() {
    return [];
  }

  @Get('luu-tru')
  getAccommodation() {
    return [];
  }

  @Get('visit-events')
  getVisitEvents() {
    return [];
  }

  @Get('bai-viet')
  getArticles() {
    return [];
  }

  @Get('video')
  getVideos() {
    return [];
  }

  @Get('cam-nang')
  getHandbooks() {
    return [];
  }

  @Get('faq')
  getFaqs() {
    return [];
  }

  private async localizeList(
    source: string,
    records: Promise<ApiRecord[]>,
    fields: string[],
    languageValue: string | undefined,
  ): Promise<ApiRecord[]> {
    const language = parseSiteLanguage(languageValue);
    return this.bilingualContent.localizeRecords(
      source,
      await records,
      language,
      fields,
    );
  }

  private async localizeOne(
    source: string,
    record: Promise<ApiRecord>,
    fields: string[],
    languageValue: string | undefined,
  ): Promise<ApiRecord> {
    const [localized] = await this.bilingualContent.localizeRecords(
      source,
      [await record],
      parseSiteLanguage(languageValue),
      fields,
    );
    return localized ?? {};
  }
}
