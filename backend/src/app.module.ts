import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { VideoUploadModule } from './api/video/VideoUploadModule';

@Module({
  imports: [VideoUploadModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
