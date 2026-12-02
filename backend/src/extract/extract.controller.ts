import {
  BadRequestException,
  Controller,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import multerOptions from 'src/config/multer.opts';
import { AiService } from 'src/ai/ai.service';
import { JwtAccessGuard } from 'src/auth/guards/jwt-access.guard';
import { ApiResponse } from '../../../packages/contracts/src';

@Controller('extract')
export class ExtractController {
  constructor(private readonly aiService: AiService) {}

  @Post()
  @UseGuards(JwtAccessGuard)
  @UseInterceptors(FilesInterceptor('screenshot', 3, multerOptions))
  async upload(
    @UploadedFiles() screenshots: Express.Multer.File[],
  ): Promise<ApiResponse<Record<string, unknown>>> {
    if (!screenshots || screenshots.length === 0) {
      throw new BadRequestException('At least one image must be uploaded.');
    }
    const data = await this.aiService.extractingInfoFromScreenshot(
      screenshots[0].buffer,
      screenshots[0].mimetype,
    );
    return {
      data,
      message: 'Job info extracted successfully',
    };
  }
}
