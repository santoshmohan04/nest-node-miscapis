/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app/app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as fs from 'fs';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  
  // Create uploads directory if it doesn't exist
  const uploadsDir = join(process.cwd(), 'uploads', 'recipes');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const mealImagesDir = join(process.cwd(), 'uploads', 'images');
  if (!fs.existsSync(mealImagesDir)) {
    fs.mkdirSync(mealImagesDir, { recursive: true });
  }
  
  // Serve static files from uploads directory
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });
  
  const config = new DocumentBuilder()
    .setTitle('Scores API')
    .setDescription('Scores API')
    .setVersion('1.0')
    .addTag('score')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  // serve Swagger UI at /docs (avoid duplicating global 'api' prefix)
  SwaggerModule.setup('docs', app, documentFactory);
  // serve a simple HTML page at / with project details and link to Swagger
  const server = app.getHttpAdapter().getInstance();
  server.get('/', (_req, res) => {
    let htmlPath = join(__dirname, 'index.html');
    // Fallback to the source directory if the file wasn't copied to dist
    if (!fs.existsSync(htmlPath)) {
      htmlPath = join(process.cwd(), 'score-api', 'src', 'index.html');
    }
    res.sendFile(htmlPath);
  });
  const allowedOrigins = (
    configService.get<string>('CORS_ORIGINS') || 'http://localhost:3000,http://localhost:4200'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);
  const port = Number(configService.get<string>('PORT') || 3000);
  await app.listen(port);
  Logger.log(
    `🚀 Application is running on: http://localhost:${port}/${globalPrefix}`
  );
}

bootstrap();
