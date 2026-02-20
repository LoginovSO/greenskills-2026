import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { mkdir } from 'fs/promises';

@Injectable()
export class VideoUploadService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads/videos');
  private readonly logger = new Logger(VideoUploadService.name);

  constructor() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async saveVideo(
    file: Express.Multer.File,
    userSearch?: string,
  ): Promise<{ filename: string; path: string }> {
    try {
      const filename = `${Date.now()}-${file.originalname}`;
      const filePath = path.join(this.uploadDir, filename);

      this.logger.log('filePath', filePath);

      // Сохраняем файл
      await fs.promises.writeFile(filePath, file.buffer);

      const dir = path.dirname(filePath);
      const baseName = path.basename(filePath, path.extname(filePath)); // '1771422267739-3'
      const folderPath = path.join(dir, baseName);

      console.log('folderPath', folderPath);
      this.logger.log('folderPath', folderPath);

      await mkdir(folderPath);

      // если передан userSearch, сохраняем его как JSON
      if (userSearch) {
        const jsonPath = path.join(folderPath, 'userSearch.json');
        await fs.promises.writeFile(
          jsonPath,
          JSON.stringify({ userSearch }, null, 2),
          'utf-8',
        );
      }

      return {
        filename,
        path: filePath,
      };
    } catch (error) {
      this.logger.log('error', error);
      throw error;
    }
  }

  async deleteVideo(filename: string): Promise<void> {
    const filePath = path.join(this.uploadDir, filename);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}
