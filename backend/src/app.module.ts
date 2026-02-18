import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { VideoUploadModule } from './api/video/VideoUploadModule';
import { VideoViewerModule } from './api/video-view/VideoViewerModule';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    VideoUploadModule,
    VideoViewerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
