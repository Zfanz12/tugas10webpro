import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { ParseStudentDto } from './dto/parse-student.dto.js';
import { ApiTokenGuard } from './guards/api-token.guard.js';

@Controller('ai')
@UseGuards(ApiTokenGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-student')
  async parseStudent(@Body() dto: ParseStudentDto) {
    const draft = await this.aiService.parseStudentFromText(dto.text);
    return {
      message:
        'Draf data mahasiswa berhasil diekstrak oleh AI (belum disimpan ke database).',
      data: draft,
    };
  }
}
