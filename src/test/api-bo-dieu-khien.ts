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
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminSessionGuard } from '../admin/quan-tri-bo-dieu-khien.js';
import { TestService } from './kiem-thu-dich-vu.js';

interface UploadedExcelFile {
  originalname: string;
  buffer: Buffer;
}

@Injectable()
export class ApiDevelopmentGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    return true;
  }
}

@Controller('api')
@UseGuards(ApiDevelopmentGuard, AdminSessionGuard)
export class ApiController {
  constructor(private readonly testService: TestService) {}

  @Get('tables')
  getTables() {
    return this.testService.getTables();
  }

  @Get('tables/:table')
  getRows(
    @Param('table') table: string,
    @Query('q') search = '',
    @Query('page') page = '1',
  ) {
    const pageNumber = Number(page);
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }

    return this.testService.getRows(table, search, pageNumber);
  }

  @Get('library')
  getLibrary(
    @Query('q') search = '',
    @Query('type') category = '',
    @Query('page') page = '1',
  ) {
    const pageNumber = Number(page);
    if (
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > Math.floor(Number.MAX_SAFE_INTEGER / 12)
    ) {
      throw new BadRequestException('Trang phải là số nguyên dương hợp lệ.');
    }

    return this.testService.getLibrary(search, category, pageNumber);
  }

  @Post('tables/:table')
  createRow(@Param('table') table: string, @Body() body: unknown) {
    return this.testService.createRow(table, body);
  }

  @Patch('tables/:table')
  updateRow(@Param('table') table: string, @Body() body: unknown) {
    return this.testService.updateRow(table, body);
  }

  @Delete('tables/:table')
  deleteRow(@Param('table') table: string, @Body() body: unknown) {
    return this.testService.deleteRow(table, body);
  }

  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024, files: 1 },
    }),
  )
  importExcel(@UploadedFile() file: UploadedExcelFile | undefined) {
    return this.testService.importExcel(this.getExcelBuffer(file));
  }

  private getExcelBuffer(file: UploadedExcelFile | undefined): Buffer {
    if (!file) {
      throw new BadRequestException('Hãy chọn một file Excel .xlsx để nhập.');
    }
    if (!file.originalname.toLocaleLowerCase('en-US').endsWith('.xlsx')) {
      throw new BadRequestException(
        'Chỉ chấp nhận file Excel định dạng .xlsx.',
      );
    }
    return file.buffer;
  }
}
