import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs/promises';

export class ClipFileDto {
  name: string;
  path: string;
  size: number;
  sizeFormatted: string;
  index: number;
  videoName: string;
  meta: IResultClip;
}

export class VideoFileDto {
  name: string;
  path: string;
  size: number;
  sizeFormatted: string;
  createdAt: Date;
  modifiedAt: Date;
}

interface IResultClip {
  id: string;
  start: number;
  end: number;
  title: string;
  description: string;
  confidence: number;
}

interface IResultJson {
  success: boolean;
  isError: boolean;
  clips: IResultClip[];
}

@Injectable()
export class VideoViewerService {
  private readonly logger = new Logger(VideoViewerService.name);
  private readonly videoExtensions = [
    '.mp4',
    '.avi',
    '.mov',
    '.mkv',
    '.wmv',
    '.flv',
    '.webm',
  ];

  constructor(private readonly configService: ConfigService) {}

  private getVideosPath(): string {
    const inputVideoPath = this.configService.get<string>('INPUT_VIDEO_PATH');
    if (!inputVideoPath) {
      throw new Error('INPUT_VIDEO_PATH не задан в .env');
    }

    if (path.isAbsolute(inputVideoPath)) {
      return inputVideoPath;
    }
    return path.join(process.cwd(), inputVideoPath);
  }

  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async getVideosList(): Promise<VideoFileDto[]> {
    const videosPath = this.getVideosPath();

    this.logger.log(`Получение списка видео из: ${videosPath}`);

    try {
      await fs.access(videosPath);
      const files = await fs.readdir(videosPath);
      const videos: VideoFileDto[] = [];

      for (const file of files) {
        const filePath = path.join(videosPath, file);
        const stat = await fs.stat(filePath);

        if (stat.isFile()) {
          const ext = path.extname(file).toLowerCase();
          if (this.videoExtensions.includes(ext)) {
            videos.push({
              name: file,
              path: `/video-viewer/stream/${encodeURIComponent(file)}`,
              size: stat.size,
              sizeFormatted: this.formatFileSize(stat.size),
              createdAt: stat.birthtime,
              modifiedAt: stat.mtime,
            });
          }
        }
      }

      return videos.sort(
        (a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime(),
      );
    } catch (error) {
      this.logger.error(`Ошибка при получении списка видео: ${error.message}`);
      return [];
    }
  }

  async getVideoFilePath(filename: string): Promise<string> {
    const videosPath = this.getVideosPath();
    const decodedFilename = decodeURIComponent(filename);
    const filePath = path.join(videosPath, decodedFilename);

    this.logger.log(`Поиск видеофайла: ${filePath}`);

    if (!(await this.fileExists(filePath))) {
      throw new NotFoundException(`Видеофайл не найден: ${decodedFilename}`);
    }

    return filePath;
  }

  async getFileStats(filePath: string): Promise<any> {
    try {
      return await fs.stat(filePath);
    } catch (error) {
      throw new NotFoundException(`Файл не найден: ${filePath}`);
    }
  }

  private getClipsBasePath(): string {
    const outputBaseDir = this.configService.get<string>('OUTPUT_BASE_DIR');
    if (!outputBaseDir) {
      throw new Error('OUTPUT_BASE_DIR не задан в .env');
    }

    if (path.isAbsolute(outputBaseDir)) {
      return outputBaseDir;
    }
    return path.join(process.cwd(), outputBaseDir);
  }

  /**
   * Получает список клипов для конкретного видео !!!!!!!!!!!!!!!!!!!!!!!!!!!
   */
  async getVideoClips(videoName: string): Promise<{
    processingStatus: boolean;
    clips: ClipFileDto[];
  }> {
    const clipsBasePath = this.getClipsBasePath();
    const decodedVideoName = decodeURIComponent(videoName);

    // Убираем расширение файла из имени для поиска папки
    const videoNameWithoutExt = path.basename(
      decodedVideoName,
      path.extname(decodedVideoName),
    );

    const clipsFolder = path.join(clipsBasePath, videoNameWithoutExt);

    this.logger.log(
      `Поиск клипов в папке: ${clipsFolder} для видео: ${decodedVideoName}`,
    );

    try {
      await fs.access(clipsFolder);
      const filesRaw = await fs.readdir(clipsFolder);
      console.log('filesRaw', filesRaw);

      const filteredFiles = filesRaw.filter(
        (file) => file !== 'userSearch.json',
      );
      const files = filteredFiles.filter((file) => !file.endsWith('.lock'));
      console.log('files', files);

      const clips: ClipFileDto[] = [];

      // если папка пустая то файл в процессе обработки
      if (files.length === 0) {
        return {
          processingStatus: true,
          clips,
        };
      }

      // кейс проверяем ли в папке файл result.json
      const fileResultExists = files.includes('result.json');
      console.log('fileResultExists', fileResultExists);
      //
      // // если нет то файл в процессе обработки
      // if (fileResultExists === false) {
      //   return {
      //     processingStatus: true,
      //     clips,
      //   };
      // }

      // console.log('fileResultExists', fileResultExists);

      // const resultFilePath = path.join(clipsFolder, 'result.json');
      // const dataResultRaw = await fs.readFile(resultFilePath, 'utf-8');
      // const dataResult = JSON.parse(dataResultRaw) as IResultJson;
      // console.log('dataResult', dataResult);

      // если есть fileResultExists и нет клипов то обработка завершена
      // if (dataResult.success && dataResult.clips.length === 0) {
      //   return {
      //     processingStatus: false,
      //     clips: [],
      //   };
      // }

      for (const file of files) {
        if (file.startsWith('clip_') && file.endsWith('.mp4')) {
          this.logger.log(`Найден клип: ${file}`);

          const filePath = path.join(clipsFolder, file);
          const stat = await fs.stat(filePath);

          const match = file.match(/clip_(\d+)\.mp4/);
          const index = match ? parseInt(match[1], 10) : 0;

          const fileName = path.parse(file).name;
          this.logger.log(`fileName: ${fileName}`);

          // подклеивем мету о видео
          const filePathJson = path.join(clipsFolder, `${fileName}.json`);
          const fileContent = await fs.readFile(filePathJson, 'utf-8');
          const metaClip = JSON.parse(fileContent) as IResultClip;
          console.log('metaClip', metaClip);

          // const dataResultMeta = dataResult.clips.find(
          //   (clip) => clip.id === fileName,
          // );
          // this.logger.log(`dataResultMeta: ${dataResultMeta}`);

          clips.push({
            name: file,
            path: `/clip-stream/${encodeURIComponent(videoNameWithoutExt)}/${encodeURIComponent(file)}`,
            size: stat.size,
            sizeFormatted: this.formatFileSize(stat.size),
            index,
            videoName: decodedVideoName,
            meta: metaClip,
          });
        }
      }

      return {
        clips: clips.sort((a, b) => a.index - b.index),
        processingStatus: fileResultExists === false,
      };
    } catch (error) {
      if (error.code === 'ENOENT') {
        this.logger.log(`Папка с клипами не найдена: ${clipsFolder}`);
        return {
          processingStatus: false,
          clips: [],
        };
      }
      this.logger.error(`Ошибка при получении клипов: ${error.message}`);
      return {
        processingStatus: false,
        clips: [],
      };
    }
  }
  /**
   * Получает путь к файлу клипа
   */
  async getClipFilePath(videoName: string, clipName: string): Promise<string> {
    const clipsBasePath = this.getClipsBasePath();
    const decodedVideoName = decodeURIComponent(videoName);
    const decodedClipName = decodeURIComponent(clipName);

    const videoNameWithoutExt = path.basename(
      decodedVideoName,
      path.extname(decodedVideoName),
    );

    const clipPath = path.join(
      clipsBasePath,
      videoNameWithoutExt,
      decodedClipName,
    );

    this.logger.log(`Поиск клипа по пути: ${clipPath}`);

    if (!(await this.fileExists(clipPath))) {
      throw new NotFoundException(
        `Клип не найден: ${decodedClipName} для видео ${decodedVideoName}`,
      );
    }

    return clipPath;
  }
}
