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
  UploadedFile,
  UnauthorizedException,
  UseGuards,
  UseInterceptors,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import ExcelJS from 'exceljs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import type { Express } from 'express';
import {
  AdminAuthService,
  type AdminRegion,
  type AdminStatisticsInteractionFilter,
  type AdminStatistics,
  type AdminUser,
} from './quan-tri-xac-thuc-dich-vu.js';
import { getEditorFieldLabel } from './trinh-sua-truong-nhan.js';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { getNationalityOptions } from '../user-auth/quoc-tich.js';
import { UserAuthService } from '../user-auth/nguoi-dung-xac-thuc-dich-vu.js';
import {
  MAX_PROFILE_AVATAR_BYTES,
  PROFILE_AVATAR_TYPES,
} from '../user-auth/ho-so-anh-dai-dien.js';
import {
  TestService,
  type ColumnMetadata,
  type DatabaseLanguage,
} from '../test/kiem-thu-dich-vu.js';

const DATABASE_EDITOR_PAGE_SIZE = 50;
type StatisticsRecordType =
  'areas' | 'destinations' | 'festivals' | 'seasons' | 'accounts';
function isStatisticsRecordType(value: string): value is StatisticsRecordType {
  return ['areas', 'destinations', 'festivals', 'seasons', 'accounts'].includes(
    value,
  );
}
const TOURISM_EXCEL_TABLES = [
  'thuc_the_diem_den',
  'noi_dung_chi_tiet',
  'hien_vat',
  'tien_ich',
  'chi_tiet_tien_ich',
  'danh_nhan',
  'chi_tiet_danh_nhan',
] as const;
const TOURISM_EXCEL_COLUMN_MAPPING_SHEET = '_excel_column_mapping';
const TOURISM_EXCEL_CELL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFB7B7B7' } },
  right: { style: 'thin', color: { argb: 'FFB7B7B7' } },
  bottom: { style: 'thin', color: { argb: 'FFB7B7B7' } },
  left: { style: 'thin', color: { argb: 'FFB7B7B7' } },
};

const TOURISM_EXCEL_COLUMN_LABELS: Record<string, string> = {
  id: 'Mã bản ghi',
  ma_thuc_the: 'Mã điểm đến',
  ma_cha: 'Mã khu vực cha',
  cap_do: 'Cấp độ',
  loai_thuc_the: 'Loại hình điểm đến',
  ten_tieng_viet: 'Tên điểm đến',
  ten_tieng_anh: 'Tên tiếng Anh',
  ten_tieng_lao: 'Tên tiếng Lào',
  ten_chinh_thuc: 'Tên chính thức',
  ten_khai_sinh: 'Tên khai sinh',
  ten_hien_vat: 'Tên hiện vật',
  ten_danh_nhan: 'Tên danh nhân',
  ten_tien_ich: 'Tên tiện ích',
  ten_le_hoi: 'Tên lễ hội',
  ten_xa_phuong: 'Tên xã, phường',
  ten_khac: 'Tên gọi khác',
  loai_hien_vat: 'Loại hiện vật',
  loai_nhan_vat: 'Loại nhân vật',
  loai_tien_ich: 'Loại tiện ích',
  phan_nhom: 'Phân nhóm',
  cap_xep_hang: 'Xếp hạng',
  so_quyet_dinh: 'Số quyết định',
  mo_hinh_quan_ly: 'Mô hình quản lý',
  don_vi_quan_ly: 'Đơn vị quản lý',
  nguoi_lien_he: 'Người liên hệ',
  so_dien_thoai: 'Số điện thoại',
  hotline: 'Đường dây nóng',
  dia_chi: 'Địa chỉ',
  dia_chi_hien_hanh: 'Địa chỉ hiện nay',
  dia_chi_cu: 'Địa chỉ trước đây',
  vi_tri: 'Vị trí',
  vi_tri_trung_bay: 'Vị trí trưng bày',
  vi_do: 'Vĩ độ',
  kinh_do: 'Kinh độ',
  do_cao: 'Độ cao',
  dien_tich: 'Diện tích',
  mo_ta_ngan: 'Mô tả ngắn',
  mo_ta_chung: 'Giới thiệu chung',
  mo_ta_chi_tiet: 'Mô tả chi tiết',
  noi_dung_thuyet_minh: 'Nội dung thuyết minh',
  noi_dung: 'Nội dung',
  lich_su: 'Lịch sử',
  lich_su_hinh_thanh: 'Lịch sử hình thành',
  y_nghia_lich_su: 'Ý nghĩa lịch sử',
  gia_tri_noi_bat: 'Giá trị nổi bật',
  gia_tri_du_lich: 'Giá trị du lịch',
  dac_diem_sinh_thai: 'Đặc điểm sinh thái',
  dac_diem_kien_truc: 'Đặc điểm kiến trúc',
  gia_tri_lich_su: 'Giá trị lịch sử',
  gia_tri_van_hoa: 'Giá trị văn hóa',
  gia_tri_nghe_thuat: 'Giá trị nghệ thuật',
  gia_tri_kien_truc: 'Giá trị kiến trúc',
  gia_tri_canh_quan: 'Giá trị cảnh quan',
  gia_tri_giao_duc: 'Giá trị giáo dục',
  gia_tri_tam_linh: 'Giá trị tâm linh',
  nien_dai: 'Niên đại',
  thoi_ky_lich_su: 'Thời kỳ lịch sử',
  chat_lieu: 'Chất liệu',
  kich_thuoc: 'Kích thước',
  tinh_trang: 'Tình trạng',
  tinh_trang_bao_quan: 'Tình trạng bảo quản',
  nguon_goc_xuat_xu: 'Nguồn gốc, xuất xứ',
  nhan_vat_lien_quan: 'Nhân vật liên quan',
  su_kien_lien_quan: 'Sự kiện liên quan',
  bao_quan: 'Bảo quản',
  quy_dinh_chup_anh: 'Quy định chụp ảnh',
  quy_dinh_trung_bay: 'Quy định trưng bày',
  danh_hieu: 'Danh hiệu',
  ngay_sinh: 'Ngày sinh',
  ngay_mat: 'Ngày mất',
  que_quan: 'Quê quán',
  noi_sinh: 'Nơi sinh',
  noi_an_tang: 'Nơi an táng',
  cong_trang_noi_bat: 'Công trạng nổi bật',
  dong_gop_cho_xu_nghe: 'Đóng góp cho xứ Nghệ',
  tu_tuong_triet_ly: 'Tư tưởng, triết lý',
  tac_pham: 'Tác phẩm',
  gia_dinh_dong_ho: 'Gia đình, dòng họ',
  di_tich_tho_tuong_niem: 'Di tích thờ tưởng niệm',
  tinh_trang_hoat_dong: 'Tình trạng hoạt động',
  gio_phuc_vu: 'Giờ phục vụ',
  mien_phi: 'Miễn phí',
  muc_gia: 'Mức giá',
  ho_tro_tiep_can: 'Hỗ trợ tiếp cận',
  don_vi_van_hanh: 'Đơn vị vận hành',
  dien_thoai: 'Điện thoại',
  trang_thiet_bi: 'Trang thiết bị',
  tieu_chuan_chat_luong: 'Tiêu chuẩn chất lượng',
  dac_diem_ky_thuat: 'Đặc điểm kỹ thuật',
  thanh_toan: 'Thanh toán',
  bien_chi_dan: 'Biển chỉ dẫn',
  ghi_chu_dac_biet: 'Ghi chú đặc biệt',
  suc_chua: 'Sức chứa',
  doi_tuong_khach_phu_hop: 'Đối tượng khách phù hợp',
  tiep_can_khuyet_tat: 'Khả năng tiếp cận cho người khuyết tật',
  luu_y_an_toan: 'Lưu ý an toàn',
  khuyen_cao: 'Khuyến cáo',
  diem_check_in: 'Điểm check-in',
  thoi_gian_mo_cua: 'Thời gian mở cửa',
  gio_hoat_dong: 'Giờ hoạt động',
  gia_ve: 'Giá vé',
  gia_ve_rieng: 'Giá vé riêng',
  thoi_gian_tham_quan_tb: 'Thời gian tham quan trung bình',
  thoi_luong_tham_quan_trung_binh: 'Thời lượng tham quan trung bình',
  thoi_diem_tham_quan_dep_nhat: 'Thời điểm tham quan đẹp nhất',
  thoi_diem_dep_nhat: 'Thời điểm đẹp nhất',
  trang_thai: 'Trạng thái',
  ghi_chu: 'Ghi chú',
  ten_muc: 'Tên mục',
  ma_muc: 'Mã mục',
  thu_tu: 'Thứ tự',
  thu_tu_hien_thi: 'Thứ tự hiển thị',
  nguon_thong_tin: 'Nguồn thông tin',
  muc_do_tin_cay: 'Mức độ tin cậy',
  nguoi_khao_sat: 'Người khảo sát',
  ngay_khao_sat: 'Ngày khảo sát',
  danh_sach_faq: 'Câu hỏi thường gặp',
  name: 'Tên',
  description: 'Mô tả',
  image_url: 'Đường dẫn hình ảnh',
  video_url: 'Đường dẫn video',
  audio_url: 'Đường dẫn âm thanh',
  title: 'Tiêu đề',
  created_at: 'Ngày tạo',
  updated_at: 'Ngày cập nhật',
};

function getTourismExcelColumnLabel(columnName: string): string {
  const languageSuffix = /_(en|lo|vi|vn)$/u.exec(columnName)?.[1];
  const baseName = columnName.replace(/_(?:en|lo|vi|vn)$/u, '');
  const editorLabel = getEditorFieldLabel(baseName);
  const label =
    editorLabel !== 'Trường dữ liệu chưa có nhãn tiếng Việt'
      ? editorLabel
      : (TOURISM_EXCEL_COLUMN_LABELS[columnName] ??
        TOURISM_EXCEL_COLUMN_LABELS[baseName] ??
        'Trường dữ liệu chưa có nhãn tiếng Việt');
  const languageName =
    languageSuffix === 'en'
      ? 'tiếng Anh'
      : languageSuffix === 'lo'
        ? 'tiếng Lào'
        : 'tiếng Việt';
  return languageSuffix ? `${label} (${languageName})` : label;
}

function setTourismExcelHeaders(
  worksheet: ExcelJS.Worksheet,
  columns: ColumnMetadata[],
): void {
  worksheet.properties.defaultRowHeight = 20;
  worksheet.columns = columns.map((column) => {
    const label =
      getTourismExcelColumnLabel(column.columnName).split('\n')[0] ??
      column.columnName;
    return {
      header: getTourismExcelColumnLabel(column.columnName),
      key: column.columnName,
      width: Math.min(44, Math.max(14, label.length + 3)),
      style: {
        font: { color: { argb: 'FF000000' } },
        fill: {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFFFFF' },
        },
        border: TOURISM_EXCEL_CELL_BORDER,
        alignment: {
          vertical: 'middle',
          wrapText: false,
        },
      },
    };
  });
  const header = worksheet.getRow(1);
  header.height = 24;
  header.font = { bold: true, color: { argb: 'FF000000' } };
  header.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFFFFFF' },
  };
  header.border = TOURISM_EXCEL_CELL_BORDER;
  header.alignment = {
    vertical: 'middle',
    horizontal: 'center',
    wrapText: false,
  };
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: Math.max(columns.length, 1) },
  };
}

function addTourismExcelColumnMapping(
  workbook: ExcelJS.Workbook,
  worksheet: ExcelJS.Worksheet,
  columns: ColumnMetadata[],
): void {
  let mappingWorksheet = workbook.getWorksheet(
    TOURISM_EXCEL_COLUMN_MAPPING_SHEET,
  );
  if (!mappingWorksheet) {
    mappingWorksheet = workbook.addWorksheet(
      TOURISM_EXCEL_COLUMN_MAPPING_SHEET,
    );
    mappingWorksheet.state = 'veryHidden';
    mappingWorksheet.addRow(['worksheet_name', 'column_number', 'column_name']);
  }
  columns.forEach((column, index) => {
    mappingWorksheet.addRow([worksheet.name, index + 1, column.columnName]);
  });
}

interface UploadedExcelFile {
  originalname: string;
  buffer: Buffer;
}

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
  @Render('quan-tri-dang-nhap')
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
    response.render('quan-tri-bang-dieu-khien', {
      adminEmail: admin.email,
      nationalityOptions: getNationalityOptions(request.query.lang),
    });
  }

  @Get('account')
  async accountPage(
    @Res() response: Response,
    @Req() request: Request,
  ): Promise<void> {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    response.render('tai-khoan-ho-so', {
      profileRole: 'admin',
      nationalityOptions: [],
    });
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
    response.render('quan-tri-thong-ke', { adminEmail: admin.email });
  }

  @Get('languages')
  async languagesPage(
    @Res() response: Response,
    @Req() request: Request,
  ): Promise<void> {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) {
      response.redirect('/admin/login');
      return;
    }
    response.render('quan-tri-ngon-ngu-quan-ly', {
      adminEmail: admin.email,
    });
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
      join(dirname(fileURLToPath(import.meta.url)), '../test/chi-muc.html'),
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
    if (!result)
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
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
    return {
      email: admin.email,
      displayName: admin.displayName,
      avatarUrl: admin.avatarUrl,
    };
  }

  @Get('profile')
  @UseGuards(AdminSessionGuard)
  async profile(@Req() request: Request) {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException();
    return admin;
  }

  @Patch('profile')
  @UseGuards(AdminSessionGuard)
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { files: 1, fileSize: MAX_PROFILE_AVATAR_BYTES },
      fileFilter: (_request, file, callback) => {
        if (!PROFILE_AVATAR_TYPES.has(file.mimetype.toLowerCase())) {
          callback(
            new BadRequestException('Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async updateProfile(
    @Req() request: Request,
    @Body() body: unknown,
    @UploadedFile() avatar?: Express.Multer.File,
  ) {
    const admin = await this.authService.getAdminForRequest(request);
    if (!admin) throw new UnauthorizedException();
    return this.authService.updateOwnProfile(admin.id, body, avatar);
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
  getStatistics(@Query('period') period = 'month'): Promise<AdminStatistics> {
    return this.authService.getStatistics(period);
  }

  @Get('statistics/interactions')
  getStatisticsInteractions(
    @Query('period') period = 'month',
    @Query('type') type = 'like',
    @Query('page') page = '1',
    @Query('scope') scope?: string,
    @Query('targetId') targetId?: string,
    @Query('includeDescendants') includeDescendants?: string,
  ) {
    const filter: AdminStatisticsInteractionFilter = {};
    if (scope !== undefined) filter.scope = scope;
    if (targetId !== undefined) filter.targetId = targetId;
    if (includeDescendants !== undefined) {
      filter.includeDescendants = includeDescendants;
    }
    return this.authService.getStatisticsInteractions(
      period,
      type,
      Number(page),
      filter,
    );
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
      pageNumber >
        Math.floor(Number.MAX_SAFE_INTEGER / DATABASE_EDITOR_PAGE_SIZE)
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

  @Get('database-editor/tables/:table/record')
  getDatabaseEditorRecord(
    @Param('table') table: string,
    @Query('key') rawKey?: string,
  ) {
    if (!rawKey || rawKey.length > 2000) {
      throw new BadRequestException('Khóa bản ghi không hợp lệ.');
    }
    let key: unknown;
    try {
      key = JSON.parse(rawKey);
    } catch {
      throw new BadRequestException('Khóa bản ghi không hợp lệ.');
    }
    return this.databaseEditor.getRow(table, { key }, true, true);
  }

  @Get('tourism/excel/template')
  async downloadTourismExcelTemplate(@Res() response: Response): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Du lịch Nghệ An';
    for (const tableName of TOURISM_EXCEL_TABLES) {
      const { columns } = await this.getCompleteTourismTable(tableName, false);
      const worksheet = workbook.addWorksheet(tableName);
      const templateColumns = columns.filter(
        (column) =>
          !column.isPrimaryKey &&
          column.isGenerated === 'NEVER' &&
          column.isIdentity !== 'YES' &&
          !column.columnDefault &&
          !['created_at', 'updated_at', 'ngay_tao', 'ngay_cap_nhat'].includes(
            column.columnName,
          ),
      );
      setTourismExcelHeaders(worksheet, templateColumns);
      addTourismExcelColumnMapping(workbook, worksheet, templateColumns);
    }
    await this.sendExcelWorkbook(
      response,
      workbook,
      'mau-nhap-du-lich-nghe-an.xlsx',
    );
  }

  @Get('tourism/excel/export/:category')
  async exportTourismExcel(
    @Param('category') category: string,
    @Query('ids') selectedIds: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    if (
      category !== 'destinations' &&
      category !== 'festivals' &&
      category !== 'best-times'
    ) {
      throw new BadRequestException('Danh mục xuất Excel không hợp lệ.');
    }
    const tableName =
      category === 'festivals' ? 'vhttdl_le_hoi' : 'thuc_the_diem_den';
    const ids =
      selectedIds === undefined ? null : this.parseExportIds(selectedIds);
    const { columns, rows } = await this.getCompleteTourismTable(
      tableName,
      true,
    );
    if (ids !== null) {
      if (category !== 'destinations') {
        const selectedRows = rows.filter((row) => ids.has(String(row.id)));
        await this.sendTourismWorkbook(
          response,
          [{ tableName, columns, rows: selectedRows }],
          `du-lieu-${category}-da-chon.xlsx`,
        );
        return;
      }

      const includedDestinations = this.includeDestinationDescendants(
        rows,
        ids,
      );
      const relatedRows = new Map<
        string,
        Map<string, Record<string, unknown>>
      >();
      const editors = await Promise.all(
        [...ids].map((id) => this.placeEditor.getEditor(Number(id))),
      );
      for (const editor of editors) {
        for (const group of editor.groups) {
          for (const record of group.records) {
            if (record.tableName === 'thuc_the_diem_den') continue;
            const tableRows = relatedRows.get(record.tableName) ?? new Map();
            const row = Object.fromEntries(
              record.fields.map((field) => [field.name, field.value]),
            );
            tableRows.set(JSON.stringify(record.key), row);
            relatedRows.set(record.tableName, tableRows);
          }
        }
      }

      const sheets = await Promise.all(
        TOURISM_EXCEL_TABLES.map(async (name) => {
          const table = await this.getCompleteTourismTable(name, false);
          const sheetRows =
            name === 'thuc_the_diem_den'
              ? includedDestinations
              : [...(relatedRows.get(name)?.values() ?? [])];
          return {
            tableName: name,
            columns: table.columns,
            rows: sheetRows,
          };
        }),
      );
      await this.sendTourismWorkbook(
        response,
        sheets,
        'du-lieu-diem-den-da-chon.xlsx',
      );
      return;
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Du lịch Nghệ An';
    const worksheet = workbook.addWorksheet(tableName);
    setTourismExcelHeaders(worksheet, columns);
    addTourismExcelColumnMapping(workbook, worksheet, columns);
    for (const row of rows) {
      worksheet.addRow(
        columns.map((column) => {
          const value = row[column.columnName];
          return value !== null &&
            typeof value === 'object' &&
            !(value instanceof Date)
            ? JSON.stringify(value)
            : (value ?? null);
        }),
      );
    }

    await this.sendExcelWorkbook(
      response,
      workbook,
      `du-lieu-${category}.xlsx`,
    );
  }

  @Get('statistics/excel/export')
  async exportStatisticsExcel(
    @Query('period') period = 'month',
    @Res() response: Response,
  ): Promise<void> {
    const statistics = await this.authService.getStatistics(period);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Du lịch Nghệ An';
    const sheets: Array<{
      name: string;
      columns: Array<[string, string]>;
      rows: Record<string, unknown>[];
    }> = [
      {
        name: 'Tổng quan',
        columns: [
          ['metric', 'Chỉ số'],
          ['total', 'Tổng số'],
          ['active', 'Đang hoạt động'],
        ],
        rows: [
          {
            metric: 'Khu vực và điểm đến',
            total: statistics.summary.locations,
            active: statistics.summary.activeLocations,
          },
          {
            metric: 'Tệp media',
            total: statistics.summary.media,
            active: statistics.summary.activeMedia,
          },
          {
            metric: 'Tài khoản người dùng',
            total: statistics.summary.users,
            active: statistics.summary.activeUsers,
          },
          {
            metric: 'Lượt thích',
            total: statistics.engagement.totals.likeCount,
            active: null,
          },
          {
            metric: 'Lượt đánh giá',
            total: statistics.engagement.totals.ratingCount,
            active: null,
          },
          {
            metric: 'Điểm đánh giá trung bình',
            total: statistics.engagement.totals.averageRating,
            active: null,
          },
          {
            metric: 'Bình luận',
            total: statistics.engagement.totals.commentCount,
            active: null,
          },
          {
            metric: 'Lượt tham quan',
            total: statistics.engagement.totals.visitCount,
            active: null,
          },
          {
            metric: 'Du khách khác nhau',
            total: statistics.engagement.totals.uniqueVisitors,
            active: null,
          },
        ],
      },
      {
        name: 'Cấp độ điểm đến',
        columns: [
          ['level', 'Cấp độ'],
          ['total', 'Tổng số'],
          ['active', 'Đang hoạt động'],
        ],
        rows: statistics.locationLevels.map((row) => ({ ...row })),
      },
      {
        name: 'Loại media',
        columns: [
          ['type', 'Loại media'],
          ['total', 'Tổng số'],
          ['active', 'Đang hoạt động'],
        ],
        rows: statistics.mediaTypes.map((row) => ({ ...row })),
      },
      {
        name: 'Đăng ký người dùng',
        columns: [
          ['month', 'Tháng'],
          ['total', 'Người dùng đăng ký'],
        ],
        rows: statistics.userRegistrations.map((row) => ({ ...row })),
      },
      {
        name: 'Phân bố đánh giá',
        columns: [
          ['rating', 'Số sao'],
          ['total', 'Số lượt đánh giá'],
        ],
        rows: statistics.engagement.ratingsByScore.map((row) => ({ ...row })),
      },
      {
        name: 'Khu vực',
        columns: [
          ['id', 'Mã'],
          ['name', 'Tên khu vực'],
          ['level', 'Cấp độ'],
          ['active', 'Trạng thái'],
          ['destinationCount', 'Số điểm du lịch'],
          ['likeCount', 'Lượt thích'],
          ['ratingCount', 'Lượt đánh giá'],
          ['averageRating', 'Điểm đánh giá trung bình'],
          ['commentCount', 'Bình luận'],
          ['visitCount', 'Lượt tham quan'],
          ['uniqueVisitors', 'Du khách khác nhau'],
        ],
        rows: statistics.engagement.areas.map((row) => ({ ...row })),
      },
      {
        name: 'Điểm du lịch',
        columns: [
          ['id', 'Mã'],
          ['name', 'Tên điểm du lịch'],
          ['level', 'Cấp độ'],
          ['active', 'Trạng thái'],
          ['bestTime', 'Thời điểm đẹp nhất'],
          ['seasonDescription', 'Mô tả mùa tham quan'],
          ['seasonalActivities', 'Hoạt động theo mùa'],
          ['weatherNotes', 'Lưu ý thời tiết'],
          ['photoSpots', 'Điểm chụp ảnh'],
          ['likeCount', 'Lượt thích'],
          ['ratingCount', 'Lượt đánh giá'],
          ['averageRating', 'Điểm đánh giá trung bình'],
          ['commentCount', 'Bình luận'],
          ['visitCount', 'Lượt tham quan'],
          ['uniqueVisitors', 'Du khách khác nhau'],
        ],
        rows: statistics.engagement.destinations.map((row) => ({ ...row })),
      },
      {
        name: 'Lễ hội',
        columns: [
          ['id', 'Mã'],
          ['name', 'Tên lễ hội'],
          ['active', 'Trạng thái'],
          ['likeCount', 'Lượt thích'],
          ['ratingCount', 'Lượt đánh giá'],
          ['averageRating', 'Điểm đánh giá trung bình'],
          ['commentCount', 'Bình luận'],
          ['visitCount', 'Lượt tham quan'],
          ['uniqueVisitors', 'Du khách khác nhau'],
        ],
        rows: statistics.engagement.festivals.map((row) => ({ ...row })),
      },
      {
        name: 'Mùa tham quan',
        columns: [
          ['id', 'Mã'],
          ['name', 'Tên điểm du lịch'],
          ['bestTime', 'Thời điểm đẹp nhất'],
          ['seasonDescription', 'Mô tả mùa tham quan'],
          ['seasonalActivities', 'Hoạt động theo mùa'],
          ['weatherNotes', 'Lưu ý thời tiết'],
          ['photoSpots', 'Điểm chụp ảnh'],
          ['active', 'Trạng thái'],
          ['likeCount', 'Lượt thích'],
          ['ratingCount', 'Lượt đánh giá'],
          ['averageRating', 'Điểm đánh giá trung bình'],
          ['commentCount', 'Bình luận'],
          ['visitCount', 'Lượt tham quan'],
          ['uniqueVisitors', 'Du khách khác nhau'],
        ],
        rows: statistics.engagement.seasons.map((row) => ({ ...row })),
      },
      {
        name: 'Tài khoản',
        columns: [
          ['id', 'Mã tài khoản'],
          ['name', 'Tên tài khoản'],
          ['active', 'Trạng thái'],
          ['createdAt', 'Ngày tạo'],
          ['likeCount', 'Lượt thích'],
          ['ratingCount', 'Lượt đánh giá'],
          ['commentCount', 'Bình luận'],
          ['pinCount', 'Lượt ghim'],
          ['visitCount', 'Lượt tham quan'],
          ['destinationsVisited', 'Số điểm đã tham quan'],
          ['totalInteractions', 'Tổng lượt tương tác'],
        ],
        rows: statistics.engagement.accounts.map((row) => ({ ...row })),
      },
      {
        name: 'Tương tác theo kỳ',
        columns: [
          ['bucket', 'Kỳ'],
          ['likeCount', 'Lượt thích'],
          ['ratingCount', 'Lượt đánh giá'],
          ['commentCount', 'Bình luận'],
          ['visitCount', 'Lượt tham quan'],
        ],
        rows: statistics.engagement.timeline.map((row) => ({ ...row })),
      },
    ];

    for (const sheet of sheets) {
      const worksheet = workbook.addWorksheet(sheet.name);
      worksheet.properties.defaultRowHeight = 20;
      worksheet.columns = sheet.columns.map(([key, header]) => ({
        header,
        key,
        width: Math.min(42, Math.max(14, header.length + 3)),
        style: {
          font: { color: { argb: 'FF000000' } },
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFFFFFFF' },
          },
          border: TOURISM_EXCEL_CELL_BORDER,
          alignment: {
            vertical: 'middle',
            wrapText: false,
          },
        },
      }));
      for (const row of sheet.rows) {
        worksheet.addRow(
          sheet.columns.map(([key]) => {
            const value = row[key];
            if (key === 'active' && typeof value === 'boolean') {
              return value ? 'Hoạt động' : 'Ngừng hoạt động';
            }
            if (
              key === 'averageRating' &&
              value !== null &&
              value !== undefined
            ) {
              return `${value} / 5`;
            }
            return value ?? null;
          }),
        );
      }
      const header = worksheet.getRow(1);
      header.height = 24;
      header.font = { bold: true, color: { argb: 'FF000000' } };
      header.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFFFFF' },
      };
      header.border = TOURISM_EXCEL_CELL_BORDER;
      header.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: false,
      };
      worksheet.views = [{ state: 'frozen', ySplit: 1 }];
      worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: Math.max(sheet.columns.length, 1) },
      };
    }

    await this.sendExcelWorkbook(
      response,
      workbook,
      `thong-ke-du-lich-${statistics.period}.xlsx`,
    );
  }

  @Get('statistics/excel/export-record')
  async exportStatisticsRecordExcel(
    @Query('period') period = 'month',
    @Query('type') type = 'destinations',
    @Query('id') id = '',
    @Res() response: Response,
  ): Promise<void> {
    if (!isStatisticsRecordType(type)) {
      throw new BadRequestException('Loại thống kê chi tiết không hợp lệ.');
    }

    const statistics = await this.authService.getStatistics(period);
    const records = {
      areas: statistics.engagement.areas,
      destinations: statistics.engagement.destinations,
      festivals: statistics.engagement.festivals,
      seasons: statistics.engagement.seasons,
      accounts: statistics.engagement.accounts,
    }[type];
    const record = records.find((item) => item.id === id);
    if (!record) {
      throw new NotFoundException('Không tìm thấy dữ liệu thống kê cần xuất.');
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Du lịch Nghệ An';
    const worksheet = workbook.addWorksheet('Báo cáo chi tiết');
    worksheet.properties.defaultRowHeight = 20;
    worksheet.columns = [
      {
        header: 'Chỉ số',
        key: 'metric',
        width: 34,
        style: {
          font: { color: { argb: 'FF000000' } },
          border: TOURISM_EXCEL_CELL_BORDER,
          alignment: { vertical: 'middle', wrapText: false },
        },
      },
      {
        header: 'Giá trị',
        key: 'value',
        width: 48,
        style: {
          font: { color: { argb: 'FF000000' } },
          border: TOURISM_EXCEL_CELL_BORDER,
          alignment: { vertical: 'middle', wrapText: false },
        },
      },
    ];
    const addReportRow = (metric: string, value: unknown): void => {
      const excelValue =
        typeof value === 'string' || typeof value === 'number'
          ? value
          : typeof value === 'boolean'
            ? value
              ? 'Hoạt động'
              : 'Ngừng hoạt động'
            : null;
      worksheet.addRow([metric, excelValue]);
    };

    addReportRow('Kỳ thống kê', statistics.period);
    addReportRow('Mã bản ghi', record.id);
    addReportRow('Tên', record.name);
    addReportRow('Trạng thái', record.active);
    addReportRow('Lượt thích', record.likeCount);
    addReportRow('Lượt đánh giá', record.ratingCount);
    addReportRow(
      'Điểm đánh giá trung bình',
      'averageRating' in record ? record.averageRating : null,
    );
    addReportRow('Bình luận', record.commentCount);
    addReportRow('Lượt tham quan', record.visitCount);
    addReportRow(
      'Du khách khác nhau',
      'uniqueVisitors' in record ? record.uniqueVisitors : null,
    );
    if ('level' in record) addReportRow('Cấp độ', record.level);
    if ('destinationCount' in record) {
      addReportRow('Số điểm du lịch', record.destinationCount);
    }
    if ('bestTime' in record) {
      addReportRow('Thời điểm tham quan đẹp nhất', record.bestTime ?? null);
      addReportRow('Mô tả mùa tham quan', record.seasonDescription ?? null);
      addReportRow('Hoạt động theo mùa', record.seasonalActivities ?? null);
      addReportRow('Lưu ý thời tiết', record.weatherNotes ?? null);
      addReportRow('Điểm chụp ảnh', record.photoSpots ?? null);
    }
    if ('createdAt' in record)
      addReportRow('Ngày tạo tài khoản', record.createdAt);
    if ('pinCount' in record) addReportRow('Lượt ghim', record.pinCount);
    if ('destinationsVisited' in record) {
      addReportRow('Số điểm đã tham quan', record.destinationsVisited);
    }
    if ('totalInteractions' in record) {
      addReportRow('Tổng lượt tương tác', record.totalInteractions);
    }
    const header = worksheet.getRow(1);
    header.height = 24;
    header.font = { bold: true, color: { argb: 'FF000000' } };
    header.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFFFF' },
    };
    header.border = TOURISM_EXCEL_CELL_BORDER;
    header.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: false,
    };
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: 2 },
    };

    await this.sendExcelWorkbook(
      response,
      workbook,
      `thong-ke-chi-tiet-${type}-${statistics.period}.xlsx`,
    );
  }

  @Post('tourism/excel/import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024, files: 1 },
    }),
  )
  importTourismExcel(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Body('mode') mode?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Chọn tệp Excel .xlsx để nhập.');
    }
    if (!file.originalname.toLocaleLowerCase('en-US').endsWith('.xlsx')) {
      throw new BadRequestException('Chỉ chấp nhận tệp Excel .xlsx.');
    }
    const importMode = mode ?? 'add';
    if (importMode !== 'add' && importMode !== 'update') {
      throw new BadRequestException(
        'Chế độ nhập Excel không hợp lệ. Chọn thêm mới hoặc cập nhật.',
      );
    }
    return this.databaseEditor.importExcel(file.buffer, true, true, importMode);
  }

  @Get('tourism/:category')
  getTourismRows(
    @Param('category') category: string,
    @Query('q') search = '',
    @Query('page') page = '1',
    @Query('parentId') parentIdValue?: string,
  ) {
    const pageNumber = Number(page);
    const parentId =
      parentIdValue === undefined ? undefined : this.parseId(parentIdValue);
    if (
      (category !== 'destinations' &&
        category !== 'festivals' &&
        category !== 'best-times') ||
      typeof search !== 'string' ||
      search.length > 200 ||
      (parentId !== undefined && category !== 'destinations') ||
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber >
        Math.floor(Number.MAX_SAFE_INTEGER / DATABASE_EDITOR_PAGE_SIZE)
    ) {
      throw new BadRequestException(
        'Danh mục, bộ lọc hoặc số trang không hợp lệ.',
      );
    }
    return this.databaseEditor.getAdminTourismRows(
      category,
      search,
      pageNumber,
      parentId,
    );
  }

  @Patch('tourism/best-times/:id')
  updateDestinationBestTime(@Param('id') id: string, @Body() body: unknown) {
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
    return this.databaseEditor.deleteAdminDestinationBestTime(this.parseId(id));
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
  updateUser(
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<AdminUser> {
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
  updatePlaceEditor(@Param('id') id: string, @Body() body: unknown) {
    return this.placeEditor.updateEditor(this.parseId(id), body);
  }

  @Post('places/:id/amenities')
  createPlaceAmenity(@Param('id') id: string, @Body() body: unknown) {
    return this.placeEditor.createAmenity(this.parseId(id), body);
  }

  @Patch('places/:id/amenities/:code')
  updatePlaceAmenity(
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    return this.placeEditor.updateAmenity(this.parseId(id), code, body);
  }

  @Delete('places/:id/amenities/:code')
  deletePlaceAmenity(@Param('id') id: string, @Param('code') code: string) {
    return this.placeEditor.deleteAmenity(this.parseId(id), code);
  }

  @Post('places/:id/artifacts')
  createPlaceArtifact(@Param('id') id: string, @Body() body: unknown) {
    return this.placeEditor.createArtifact(this.parseId(id), body);
  }

  @Patch('places/:id/artifacts/:code')
  updatePlaceArtifact(
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    return this.placeEditor.updateArtifact(this.parseId(id), code, body);
  }

  @Delete('places/:id/artifacts/:code')
  deletePlaceArtifact(@Param('id') id: string, @Param('code') code: string) {
    return this.placeEditor.deleteArtifact(this.parseId(id), code);
  }

  @Post('places/:id/figures')
  createPlaceFigure(@Param('id') id: string, @Body() body: unknown) {
    return this.placeEditor.createFigure(this.parseId(id), body);
  }

  @Patch('places/:id/figures/:code')
  updatePlaceFigure(
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    return this.placeEditor.updateFigure(this.parseId(id), code, body);
  }

  @Delete('places/:id/figures/:code')
  deletePlaceFigure(@Param('id') id: string, @Param('code') code: string) {
    return this.placeEditor.deleteFigure(this.parseId(id), code);
  }

  private parseId(value: string): number {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã bản ghi không hợp lệ.');
    }
    return id;
  }

  private parseExportIds(value: string): Set<string> {
    const values = value.split(',');
    if (
      values.length === 0 ||
      values.length > 500 ||
      values.some((entry) => !/^[1-9]\d*$/u.test(entry))
    ) {
      throw new BadRequestException(
        'Danh sách mã xuất Excel không hợp lệ (tối đa 500 mã).',
      );
    }
    const ids = new Set(values);
    if ([...ids].some((value) => !Number.isSafeInteger(Number(value)))) {
      throw new BadRequestException('Mã bản ghi xuất Excel vượt giới hạn.');
    }
    return ids;
  }

  private includeDestinationDescendants(
    rows: Record<string, unknown>[],
    selectedIds: Set<string>,
  ): Record<string, unknown>[] {
    const includedIds = new Set(selectedIds);
    const includedCodes = new Set<string>();
    for (const row of rows) {
      if (includedIds.has(String(row.id)) && row.ma_thuc_the !== null) {
        includedCodes.add(String(row.ma_thuc_the));
      }
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const row of rows) {
        const id = String(row.id);
        if (includedIds.has(id) || !includedCodes.has(String(row.ma_cha))) {
          continue;
        }
        includedIds.add(id);
        changed = true;
      }
      for (const row of rows) {
        if (includedIds.has(String(row.id)) && row.ma_thuc_the !== null) {
          includedCodes.add(String(row.ma_thuc_the));
        }
      }
    }
    return rows.filter((row) => includedIds.has(String(row.id)));
  }

  private async sendTourismWorkbook(
    response: Response,
    sheets: Array<{
      tableName: string;
      columns: ColumnMetadata[];
      rows: Record<string, unknown>[];
    }>,
    filename: string,
  ): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Du lịch Nghệ An';
    for (const sheet of sheets) {
      const worksheet = workbook.addWorksheet(sheet.tableName);
      setTourismExcelHeaders(worksheet, sheet.columns);
      addTourismExcelColumnMapping(workbook, worksheet, sheet.columns);
      for (const row of sheet.rows) {
        worksheet.addRow(
          sheet.columns.map((column) => {
            const value = row[column.columnName];
            return value !== null &&
              typeof value === 'object' &&
              !(value instanceof Date)
              ? JSON.stringify(value)
              : (value ?? null);
          }),
        );
      }
    }
    await this.sendExcelWorkbook(response, workbook, filename);
  }

  private async getCompleteTourismTable(
    tableName: string,
    includeRows: boolean,
  ): Promise<{
    columns: ColumnMetadata[];
    rows: Record<string, unknown>[];
  }> {
    return this.databaseEditor.getAdminExcelTable(tableName, includeRows);
  }

  private async sendExcelWorkbook(
    response: Response,
    workbook: ExcelJS.Workbook,
    filename: string,
  ): Promise<void> {
    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`,
    );
    await workbook.xlsx.write(response);
    response.end();
  }
}
