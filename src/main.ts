import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import * as path from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.use(helmet({ contentSecurityPolicy: false }));
  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('FlagForge API')
    .setDescription(
      'Multi-environment feature flag & canary rollout engine with deterministic SHA-256 bucketing, targeting rules, and audit logs.',
    )
    .setVersion('1.0.0')
    .addApiKey(
      { type: 'apiKey', name: 'x-api-key', in: 'header' },
      'env-api-key',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  app.use('/assets', express.static(path.join(process.cwd(), 'public')));

  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'FlagForge API Docs',
    customfavIcon: '/assets/logo-icon.png',
  });

  const port = Number(process.env.PORT) || 4002;
  await app.listen(port, '0.0.0.0');
  console.log(`FlagForge API running on http://localhost:${port}/docs`);
}

await bootstrap();
