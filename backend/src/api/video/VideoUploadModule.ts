import { Module } from '@nestjs/common';
import { VideoUploadController } from './VideoUploadController';
import { VideoUploadService } from './VideoUploadService';

@Module({
  controllers: [VideoUploadController],
  providers: [VideoUploadService],
})
export class VideoUploadModule {}
