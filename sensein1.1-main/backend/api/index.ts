import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import { json, urlencoded } from 'express';
import {
  AllExceptionsFilter,
  buildCorsOriginValidator,
  securityHeadersMiddleware,
} from '../src/common/http-security';

const express = require('express');

const server = express();
server.disable('x-powered-by');
let bootstrapPromise: Promise<void> | null = null;

async function bootstrapServerless(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const app = await NestFactory.create(AppModule, new ExpressAdapter(server));

      app.use(securityHeadersMiddleware);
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

      await app.init();
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}

export default async function handler(req: any, res: any) {
  await bootstrapServerless();
  return server(req, res);
}
