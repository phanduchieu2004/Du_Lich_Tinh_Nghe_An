import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MapCatalogService } from './ban-do-danh-muc-dich-vu.js';
import { MapRoutingService } from './ban-do-dinh-tuyen-dich-vu.js';
import { BanDoService } from './ban-do-dich-vu.js';
import { parseSiteLanguage } from '../ngon-ngu/ngon-ngu-dich-vu.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';

@Controller('api/map')
export class BanDoController {
  constructor(
    private readonly banDoService: BanDoService,
    private readonly mapCatalogService: MapCatalogService,
    private readonly mapRoutingService: MapRoutingService,
  ) {}

  @Get('places')
  @Header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
  async getPlaces(@Query('lang') lang?: string) {
    return (await this.mapCatalogService.getCatalog(parseSiteLanguage(lang)))
      .places;
  }

  @Get('places/:id/records')
  getPlaceRecords(
    @Param('id') id: string,
    @Query('lang') lang?: string,
  ) {
    return this.mapCatalogService.getPlaceRecords(
      id,
      parseSiteLanguage(lang),
    );
  }

  @Get('catalog')
  @Header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
  getCatalog(@Query('lang') lang?: string) {
    return this.mapCatalogService.getCatalog(parseSiteLanguage(lang));
  }

  @Get('destination-images')
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  getDestinationImages() {
    return this.mapCatalogService.getDestinationImages();
  }

  @Get('geocode')
  @UseGuards(UserOrAdminSessionGuard)
  locatePlace(@Query('id') id: string | undefined) {
    return this.mapCatalogService.locatePlace(id);
  }

  @Post('route')
  getRoute(
    @Body('points') points: unknown,
    @Body('profile') profile: unknown,
    @Body('optimize') optimize?: unknown,
  ) {
    if (optimize === true) {
      return this.mapRoutingService.optimizeRoute(points, profile);
    }
    return this.mapRoutingService.getRoute(points, profile);
  }

  @Post('route/optimize')
  optimizeRoute(
    @Body('points') points: unknown,
    @Body('profile') profile: unknown,
  ) {
    return this.mapRoutingService.optimizeRoute(points, profile);
  }

  @Get('heritage')
  @Header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
  async getHeritageSites(@Query('lang') lang?: string) {
    const { places } = await this.mapCatalogService.getCatalog(
      parseSiteLanguage(lang),
    );
    return places.filter((place) => {
      const type = place.type
        ?.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('vi');
      return (
        type?.includes('heritage') ||
        type?.includes('di tich') ||
        type?.includes('di t?ch') ||
        type?.includes('di san') ||
        type?.includes('di s?n') ||
        type?.includes('danh lam thang canh')
      );
    });
  }

}
