import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Patch,
  Query,
  Render,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import {
  AdminAuthService,
  type AdminRegion,
  type AdminStatistics,
  type AdminUser,
} from './admin-auth.service.js';
import { AdminPlaceEditorService } from './admin-place-editor.service.js';
import { UserAuthService } from '../user-auth/user-auth.service.js';
import {
  TestService,
  type DatabaseLanguage,
} from '../test/test.service.js';

const DATABASE_EDITOR_PAGE_SIZE = 50;

function isDatabaseLanguage(language: string): language is DatabaseLanguage {
  return language === 'vi' || language === 'en' || language === 'lo';
}

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(private readonly authService: AdminAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException('Vui lòng đăng nhập lại.');
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(request.method) &&
      request.headers['x-admin-request'] !== '1'
    ) {
      throw new ForbiddenException('Yêu cầu quản trị không hợp lệ.');
    }
    return true;
  }
}

@Controller('admin')
export class AdminPageController {
  constructor(private readonly authService: AdminAuthService) {}

  @Get('login')
  @Render('admin-login')
  loginPage(): Record<string, never> {
    return {};
  }

  @Get()
  async dashboard(
    @Res() response: Response,
    @Req() request: Request,
  ): Promise<void> {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    response.render('admin-dashboard', { adminEmail: admin.email });
  }

  @Get('statistics')
  async statisticsPage(
    @Res() response: Response,
    @Req() request: Request,
  ): Promise<void> {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    response.render('admin-statistics', { adminEmail: admin.email });
  }

  @Get('database')
  async databasePage(
    @Res() response: Response,
    @Req() request: Request,
  ): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    response.sendFile(
      join(dirname(fileURLToPath(import.meta.url)), '../test/index.html'),
    );
  }
}

@Controller('api/admin')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @Post('login')
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    const input = this.readObject(body);
    const result = await this.authService.login(input.email, input.password);
    if (!result) throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    response.clearCookie(UserAuthService.cookieName, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
    response.cookie(AdminAuthService.cookieName, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: AdminAuthService.sessionTtlMs,
    });
    return { ok: true };
  }

  @Get('session')
  async session(@Req() request: Request) {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException();
    return { email: admin.email };
  }

  @Post('logout')
  @UseGuards(AdminSessionGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    await this.authService.logout(request);
    response.clearCookie(AdminAuthService.cookieName, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
    return { ok: true };
  }

  private readObject(input: unknown): Record<string, unknown> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Dữ liệu đăng nhập không hợp lệ.');
    }
    return input as Record<string, unknown>;
  }
}

@Controller('api/admin')
@UseGuards(AdminSessionGuard)
export class AdminManagementController {
  constructor(
    private readonly authService: AdminAuthService,
    private readonly placeEditor: AdminPlaceEditorService,
    private readonly databaseEditor: TestService,
  ) {}

  @Get('regions')
  getRegions(): Promise<AdminRegion[]> {
    return this.authService.listRegions();
  }

  @Get('statistics')
  getStatistics(): Promise<AdminStatistics> {
    return this.authService.getStatistics();
  }

  @Get('database/tables')
  getDatabaseTables(): Promise<{ schema: string; tables: string[] }> {
    return this.authService.listDatabaseTables();
  }

  @Get('database/tables/:table')
  getDatabaseTableRows(
    @Param('table') table: string,
    @Query('page') page = '1',
  ) {
    const pageNumber = Number(page);
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }
    return this.authService.getDatabaseTableRows(table, pageNumber);
  }

  @Get('database-editor/tables')
  getDatabaseEditorTables(): Promise<{ schema: string; tables: string[] }> {
    return this.databaseEditor.getTables(true, true);
  }

  @Get('database-editor/tables/:table')
  getDatabaseEditorRows(
    @Param('table') table: string,
    @Query('q') search = '',
    @Query('page') page = '1',
    @Query('language') language: string = 'vi',
  ) {
    const pageNumber = Number(page);
    if (
      typeof search !== 'string' ||
      search.length > 200 ||
      !isDatabaseLanguage(language) ||
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > Math.floor(Number.MAX_SAFE_INTEGER / DATABASE_EDITOR_PAGE_SIZE)
    ) {
      throw new BadRequestException('Bộ lọc hoặc số trang không hợp lệ.');
    }
    return this.databaseEditor.getRows(
      table,
      search,
      pageNumber,
      true,
      true,
      language,
    );
  }

  @Get('tourism/:category')
  getTourismRows(
    @Param('category') category: string,
    @Query('q') search = '',
    @Query('page') page = '1',
  ) {
    const pageNumber = Number(page);
    if (
      (category !== 'destinations' &&
        category !== 'festivals' &&
        category !== 'best-times') ||
      typeof search !== 'string' ||
      search.length > 200 ||
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > Math.floor(Number.MAX_SAFE_INTEGER / DATABASE_EDITOR_PAGE_SIZE)
    ) {
      throw new BadRequestException(
        'Danh mục, bộ lọc hoặc số trang không hợp lệ.',
      );
    }
    return this.databaseEditor.getAdminTourismRows(
      category,
      search,
      pageNumber,
    );
  }

  @Patch('tourism/best-times/:id')
  updateDestinationBestTime(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    if (
      typeof body !== 'object' ||
      body === null ||
      Array.isArray(body) ||
      !Object.hasOwn(body, 'bestTime')
    ) {
      throw new BadRequestException('Gợi ý mùa tham quan không hợp lệ.');
    }
    return this.databaseEditor.updateAdminDestinationBestTime(
      this.parseId(id),
      body,
    );
  }

  @Delete('tourism/best-times/:id')
  deleteDestinationBestTime(@Param('id') id: string) {
    return this.databaseEditor.deleteAdminDestinationBestTime(
      this.parseId(id),
    );
  }

  @Post('database-editor/tables/:table')
  createDatabaseEditorRow(
    @Param('table') table: string,
    @Body() body: unknown,
  ) {
    return this.databaseEditor.createRow(table, body, true, true);
  }

  @Patch('database-editor/tables/:table')
  updateDatabaseEditorRow(
    @Param('table') table: string,
    @Body() body: unknown,
  ) {
    return this.databaseEditor.updateRow(table, body, true, true);
  }

  @Delete('database-editor/tables/:table')
  deleteDatabaseEditorRow(
    @Param('table') table: string,
    @Body() body: unknown,
  ) {
    return this.databaseEditor.deleteRow(table, body, true, true);
  }

  @Post('regions')
  createRegion(@Body() body: unknown): Promise<AdminRegion> {
    return this.authService.createRegion(body);
  }

  @Patch('regions/:id')
  updateRegion(
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<AdminRegion> {
    return this.authService.updateRegion(this.parseId(id), body);
  }

  @Delete('regions/:id')
  deleteRegion(@Param('id') id: string) {
    return this.authService.deleteRegion(this.parseId(id));
  }

  @Get('users')
  getUsers(): Promise<AdminUser[]> {
    return this.authService.listUsers();
  }

  @Post('users')
  createUser(@Body() body: unknown): Promise<AdminUser> {
    return this.authService.createUser(body);
  }

  @Patch('users/:id')
  updateUser(@Param('id') id: string, @Body() body: unknown): Promise<AdminUser> {
    return this.authService.updateUser(this.parseId(id), body);
  }

  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.authService.deleteUser(this.parseId(id));
  }

  @Get('places/:id/editor')
  getPlaceEditor(@Param('id') id: string) {
    return this.placeEditor.getEditor(this.parseId(id));
  }

  @Patch('places/:id/editor')
  updatePlaceEditor(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.placeEditor.updateEditor(this.parseId(id), body);
  }

  private parseId(value: string): number {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã bản ghi không hợp lệ.');
    }
    return id;
  }
}
