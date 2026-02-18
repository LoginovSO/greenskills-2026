import {
  Controller,
  Get,
  Param,
  Res,
  Logger,
  HttpStatus,
  Header,
} from '@nestjs/common';
import type { Response } from 'express';
import { createReadStream } from 'fs';
import { VideoViewerService } from './VideoViewerService';

@Controller('video-viewer')
export class VideoViewerController {
  private readonly logger = new Logger(VideoViewerController.name);

  constructor(private readonly videoViewerService: VideoViewerService) {}

  @Get('list')
  async getVideosList() {
    try {
      const videos = await this.videoViewerService.getVideosList();
      return {
        success: true,
        data: videos,
        count: videos.length,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Ошибка при получении списка видео: ${error.message}`);
      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('stream/:filename')
  @Header('Accept-Ranges', 'bytes')
  @Header('Content-Type', 'video/mp4')
  async streamVideo(
    @Param('filename') filename: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    try {
      const decodedFilename = decodeURIComponent(filename);
      this.logger.log(`Запрос на стриминг видео: ${decodedFilename}`);

      const videoPath =
        await this.videoViewerService.getVideoFilePath(decodedFilename);
      const stat = await this.videoViewerService.getFileStats(videoPath);
      const fileSize = stat.size;

      const range = res.req.headers.range;

      // CORS заголовки
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Range');
      res.setHeader(
        'Access-Control-Expose-Headers',
        'Content-Range, Content-Length, Accept-Ranges',
      );

      if (range) {
        // Парсим range заголовок (например: "bytes=0-1000")
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = end - start + 1;

        this.logger.log(`Range запрос: ${start}-${end}/${fileSize}`);

        const stream = createReadStream(videoPath, { start, end });

        res.status(HttpStatus.PARTIAL_CONTENT);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', chunksize);

        stream.pipe(res);

        stream.on('error', (error) => {
          this.logger.error(`Ошибка при стриминге видео: ${error.message}`);
          if (!res.headersSent) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).end();
          }
        });
      } else {
        // Полная загрузка видео
        this.logger.log(`Полная загрузка видео, размер: ${fileSize}`);

        const stream = createReadStream(videoPath);

        res.status(HttpStatus.OK);
        res.setHeader('Content-Length', fileSize);

        stream.pipe(res);

        stream.on('error', (error) => {
          this.logger.error(`Ошибка при стриминге видео: ${error.message}`);
          if (!res.headersSent) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).end();
          }
        });
      }
    } catch (error) {
      this.logger.error(`Ошибка при стриминге видео: ${error.message}`);

      if (!res.headersSent) {
        res.status(HttpStatus.NOT_FOUND).json({
          success: false,
          error: 'Видео не найдено',
        });
      }
    }
  }

  // Обработка OPTIONS запросов для CORS
  @Get('stream/:filename')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Access-Control-Allow-Methods', 'GET, OPTIONS')
  @Header('Access-Control-Allow-Headers', 'Range')
  @Header(
    'Access-Control-Expose-Headers',
    'Content-Range, Content-Length, Accept-Ranges',
  )
  optionsStream() {
    return;
  }

  @Get('clips/:videoName')
  async getVideoClips(@Param('videoName') videoName: string) {
    try {
      this.logger.log(`Запрос клипов для видео: ${videoName}`);
      const data = await this.videoViewerService.getVideoClips(videoName);
      return {
        success: true,
        processingStatus: data.processingStatus,
        data: data.clips,
        count: data.clips.length,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Ошибка при получении клипов: ${error.message}`);
      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('clip-stream/:videoName/:clipName')
  @Header('Accept-Ranges', 'bytes')
  @Header('Content-Type', 'video/mp4')
  async streamClip(
    @Param('videoName') videoName: string,
    @Param('clipName') clipName: string,
    @Res({ passthrough: false }) res: Response,
  ) {
    try {
      const decodedVideoName = decodeURIComponent(videoName);
      const decodedClipName = decodeURIComponent(clipName);

      this.logger.log(
        `Запрос клипа: video=${decodedVideoName}, clip=${decodedClipName}`,
      );

      const clipPath = await this.videoViewerService.getClipFilePath(
        decodedVideoName,
        decodedClipName,
      );
      const stat = await this.videoViewerService.getFileStats(clipPath);
      const fileSize = stat.size;

      const range = res.req.headers.range;

      // CORS заголовки
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Range');
      res.setHeader(
        'Access-Control-Expose-Headers',
        'Content-Range, Content-Length, Accept-Ranges',
      );

      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = end - start + 1;

        this.logger.log(`Range запрос для клипа: ${start}-${end}/${fileSize}`);

        const stream = createReadStream(clipPath, { start, end });

        res.status(HttpStatus.PARTIAL_CONTENT);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', chunksize);

        stream.pipe(res);

        stream.on('error', (error) => {
          this.logger.error(`Ошибка при стриминге клипа: ${error.message}`);
          if (!res.headersSent) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).end();
          }
        });
      } else {
        this.logger.log(`Полная загрузка клипа, размер: ${fileSize}`);

        const stream = createReadStream(clipPath);

        res.status(HttpStatus.OK);
        res.setHeader('Content-Length', fileSize);

        stream.pipe(res);

        stream.on('error', (error) => {
          this.logger.error(`Ошибка при стриминге клипа: ${error.message}`);
          if (!res.headersSent) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).end();
          }
        });
      }
    } catch (error) {
      this.logger.error(`Ошибка при стриминге клипа: ${error.message}`);

      if (!res.headersSent) {
        res.status(HttpStatus.NOT_FOUND).json({
          success: false,
          error: 'Клип не найден',
        });
      }
    }
  }

  // OPTIONS обработчик для clip-stream
  @Get('clip-stream/:videoName/:clipName')
  @Header('Access-Control-Allow-Origin', '*')
  @Header('Access-Control-Allow-Methods', 'GET, OPTIONS')
  @Header('Access-Control-Allow-Headers', 'Range')
  @Header(
    'Access-Control-Expose-Headers',
    'Content-Range, Content-Length, Accept-Ranges',
  )
  optionsClip() {
    return;
  }
}
