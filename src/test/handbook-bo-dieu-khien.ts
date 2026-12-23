import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import type { Express } from 'express';
import { AdminSessionGuard } from '../admin/quan-tri-bo-dieu-khien.js';
import { AdminAuthService } from '../admin/quan-tri-xac-thuc-dich-vu.js';
import { TestService } from './kiem-thu-dich-vu.js';
import {
  BilingualContentService,
  parseSiteLanguage,
} from '../ngon-ngu/ngon-ngu-dich-vu.js';

@Injectable()
export class HandbookManagementGuard implements CanActivate {
  constructor(private readonly adminSessionGuard: AdminSessionGuard) {}

  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    return this.adminSessionGuard.canActivate(context);
  }
}

@Controller('api/handbooks')
export class HandbookController {
  constructor(
    private readonly testService: TestService,
    private readonly bilingualContent: BilingualContentService,
  ) {}

  @Get()
  async getPublishedHandbooks(@Query('lang') lang?: string) {
    const records = await this.testService.getHandbooks(true);
    return this.bilingualContent.localizeRecords(
      'handbooks',
      records,
      parseSiteLanguage(lang),
      ['title', 'description', 'category'],
    );
  }

  @Get('manage')
  @UseGuards(HandbookManagementGuard)
  getHandbooksForManagement() {
    return this.testService.getHandbooks(false);
  }

  @Get('manage/:id/file')
  @UseGuards(HandbookManagementGuard)
  async previewUnpublishedHandbook(
    @Param('id') idValue: string,
    @Res() response: Response,
  ): Promise<void> {
    const file = await this.testService.getHandbookFile(
      this.parseId(idValue),
      false,
    );
    this.sendPdf(response, file.file_name, file.file_data);
  }

  @Get(':id/file')
  async getPublishedHandbookFile(
    @Param('id') idValue: string,
    @Res() response: Response,
  ): Promise<void> {
    const file = await this.testService.getHandbookFile(
      this.parseId(idValue),
      true,
    );
    this.sendPdf(response, file.file_name, file.file_data);
  }

  @Post()
  @UseGuards(HandbookManagementGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 50 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (
          file.mimetype !== 'application/pdf' ||
          !file.originalname.toLocaleLowerCase('en-US').endsWith('.pdf')
        ) {
          callback(
            new BadRequestException(
              'Chỉ chấp nhận tệp cẩm nang định dạng PDF.',
            ),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  createHandbook(
    @Body() body: unknown,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (
      !file?.buffer ||
      file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
    ) {
      throw new BadRequestException(
        'Tệp tải lên không phải tài liệu PDF hợp lệ.',
      );
    }
    const values = this.readFields(body, true);
    const fileName = this.safeFileName(file.originalname);
    return this.testService.createHandbook({
      ...values,
      fileName,
      fileData: file.buffer,
    });
  }

  @Patch(':id')
  @UseGuards(HandbookManagementGuard)
  updateHandbook(@Param('id') idValue: string, @Body() body: unknown) {
    return this.testService.updateHandbook(
      this.parseId(idValue),
      this.readFields(body, false),
    );
  }

  @Delete(':id')
  @UseGuards(HandbookManagementGuard)
  deleteHandbook(@Param('id') idValue: string) {
    return this.testService.deleteHandbook(this.parseId(idValue));
  }

  private parseId(value: string): number {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('Mã cẩm nang không hợp lệ.');
    }
    return id;
  }

  private readFields(
    input: unknown,
    requirePublished: boolean,
  ): {
    title: string;
    titleEn: string | null;
    description: string | null;
    descriptionEn: string | null;
    category: string;
    categoryEn: string | null;
    isPublished: boolean;
  } {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new BadRequestException('Thông tin cẩm nang không hợp lệ.');
    }
    const values = input as Record<string, unknown>;
    const title = this.readText(values.title, 'Tiêu đề', 250, true);
    const titleEn = this.readText(values.title_en, 'English title', 250, false);
    const description = this.readText(values.description, 'Mô tả', 5000, false);
    const descriptionEn = this.readText(
      values.description_en,
      'English description',
      5000,
      false,
    );
    const category = this.readText(values.category, 'Danh mục', 100, true);
    const categoryEn = this.readText(
      values.category_en,
      'English category',
      100,
      false,
    );
    const published = values.is_published ?? values.isPublished;
    if (
      published !== true &&
      published !== false &&
      published !== 'true' &&
      published !== 'false'
    ) {
      if (requirePublished) {
        throw new BadRequestException('Hãy chọn trạng thái hiển thị cẩm nang.');
      }
      throw new BadRequestException('Trạng thái hiển thị không hợp lệ.');
    }
    return {
      title,
      titleEn: titleEn || null,
      description: description || null,
      descriptionEn: descriptionEn || null,
      category,
      categoryEn: categoryEn || null,
      isPublished: published === true || published === 'true',
    };
  }

  private readText(
    value: unknown,
    label: string,
    maxLength: number,
    required: boolean,
  ): string {
    if (typeof value !== 'string') {
      if (!required && (value === undefined || value === null)) return '';
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    const text = value.trim();
    if ((!text && required) || text.length > maxLength) {
      throw new BadRequestException(
        `${label} ${required ? 'không được để trống và' : ''} tối đa ${maxLength} ký tự.`,
      );
    }
    return text;
  }

  private safeFileName(value: string): string {
    const fileName = value
      .replace(/^.*[\\/]/u, '')
      .replace(/"/gu, '_')
      .slice(0, 250);
    if (!fileName.toLocaleLowerCase('en-US').endsWith('.pdf')) {
      throw new BadRequestException(
        'Tên tệp cẩm nang phải có phần mở rộng .pdf.',
      );
    }
    return fileName;
  }

  private sendPdf(
    response: Response,
    fileName: string,
    fileData: Buffer,
  ): void {
    const safeName = encodeURIComponent(fileName).replaceAll("'", '%27');
    response
      .set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename*=UTF-8''${safeName}`,
        'Content-Length': fileData.length,
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(fileData);
  }
}

@Controller('cam-nang')
export class HandbookPageController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Get('quan-ly')
  async showManagementPage(
    @Req() request: Request,
    @Res() response: Response,
    @Query('embed') embeddedMode?: string,
  ): Promise<void> {
    if (!(await this.adminAuthService.getAdminForRequest(request))) {
      response.redirect('/admin/login');
      return;
    }
    response.render('cam-nang-quan-ly', {
      embedded: embeddedMode === '1',
    });
  }
}
