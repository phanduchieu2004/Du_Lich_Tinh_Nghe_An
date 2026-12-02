import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  TourismAssistantService,
  type AssistantLength,
} from './tro-ly.service.js';
import {
  parseSiteLanguage,
  type SiteLanguage,
} from '../ngon-ngu/ngon-ngu.service.js';
import { UserSessionGuard } from '../user-auth/user-auth.controller.js';

@Controller('api/tro-ly-du-lich')
@UseGuards(UserSessionGuard)
export class TourismAssistantController {
  constructor(private readonly assistantService: TourismAssistantService) {}

  @Post('chat')
  ask(@Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Nội dung câu hỏi không hợp lệ.');
    }

    if (!('question' in body) || typeof body.question !== 'string') {
      throw new BadRequestException('Vui lòng nhập câu hỏi.');
    }

    const question = body.question.trim();
    if (!question || question.length > 500) {
      throw new BadRequestException(
        'Câu hỏi phải có từ 1 đến 500 ký tự.',
      );
    }

    let length: AssistantLength = 'standard';
    if ('length' in body) {
      if (
        body.length !== 'short' &&
        body.length !== 'standard' &&
        body.length !== 'detailed'
      ) {
        throw new BadRequestException('Độ dài câu trả lời không hợp lệ.');
      }
      length = body.length;
    }

    let language: SiteLanguage = 'vi';
    if ('language' in body) {
      if (typeof body.language !== 'string') {
        throw new BadRequestException('Ngôn ngữ không hợp lệ.');
      }
      language = parseSiteLanguage(body.language);
    }

    return this.assistantService.answer(question, length, language);
  }
}
