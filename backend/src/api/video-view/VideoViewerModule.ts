import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { VideoViewerService } from './VideoViewerService';
import { VideoViewerController } from './VideoViewerController';

@Module({
  imports: [ConfigModule],
  controllers: [VideoViewerController],
  providers: [VideoViewerService],
  exports: [VideoViewerService],
})
export class VideoViewerModule {}
