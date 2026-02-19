import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    // origin: 'http://localhost:3000', // Разрешаем запросы с localhost:3000
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://45.80.129.31:3000',
    ],
    credentials: true, // Разрешаем отправку кук
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'X-Requested-With',
      'Range',
    ],
    exposedHeaders: ['Authorization', 'Content-Range', 'Accept-Ranges'],
  });

  const port = process.env.PORT ?? 3001;
  console.info('App started on port', port);

  await app.listen(port);
}
bootstrap();
