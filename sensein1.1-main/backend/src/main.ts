import * as dns from 'dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Ignore if not permitted
}
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger, INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded } from 'express';
import {
  AllExceptionsFilter,
  buildCorsOriginValidator,
  securityHeadersMiddleware,
} from './common/http-security';

export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule);

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.disable('x-powered-by');
  app.use(securityHeadersMiddleware);

  // Capture rawBody for Cashfree webhooks; keep request payload limit reasonable
  app.use(
    json({
      limit: '15mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: '15mb' }));

  app.enableCors({
    origin: buildCorsOriginValidator(),
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    const config = new DocumentBuilder()
      .setTitle('SENSEIN PROFESSIONAL — Luxury Cosmetics & Haircare API')
      .setDescription(
        'Enterprise microservice architecture for SENSEIN luxury cosmetics.',
      )
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  return app;
}

// Standalone server bootstrap (npm run dev / npm start)
async function bootstrap() {
  const logger = new Logger('SENSEIN-API');
  const app = await createApp();
  const port = process.env.PORT || 4000;
  await app.listen(port);
  logger.log(`SENSEIN PROFESSIONAL Backend is active on http://localhost:${port}`);
  logger.log(`Swagger OpenAPI documentation available at http://localhost:${port}/api/docs`);
}

bootstrap();
