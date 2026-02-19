import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  MaxFileSizeValidator,
  ParseFilePipe,
  FileTypeValidator,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VideoUploadService } from './VideoUploadService';

@Controller('upload')
export class VideoUploadController {
  constructor(private readonly videoUploadService: VideoUploadService) {}

  @Post('video')
  @UseInterceptors(FileInterceptor('video'))
  async uploadVideo(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 500 * 1024 * 1024 }), // 500MB
          new FileTypeValidator({ fileType: /(mp4|mov|avi|mkv)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body('userSearch') userSearch?: string,
  ) {
    console.log('file', file);
    if (!file) {
      throw new BadRequestException('Файл не предоставлен');
    }

    const savedVideo = await this.videoUploadService.saveVideo(
      file,
      userSearch,
    );

    return {
      message: 'Видео успешно загружено',
      data: savedVideo,
    };
  }
}
