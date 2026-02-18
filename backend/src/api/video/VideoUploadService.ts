import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class VideoUploadService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads/videos');

  constructor() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async saveVideo(
    file: Express.Multer.File,
  ): Promise<{ filename: string; path: string }> {
    const filename = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(this.uploadDir, filename);

    console.log('filePath', filePath);

    // Сохраняем файл
    await fs.promises.writeFile(filePath, file.buffer);

    return {
      filename,
      path: filePath,
    };
  }

  async deleteVideo(filename: string): Promise<void> {
    const filePath = path.join(this.uploadDir, filename);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}
