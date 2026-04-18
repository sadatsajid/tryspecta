import 'dotenv/config';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupSwagger } from './swagger/setup-swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  setupSwagger(app);
  const port = Number(process.env.PORT || 3001);
  await app.listen(port);
  const docsPath = (process.env.SWAGGER_PATH || 'docs').replace(/^\/+/, '');
  console.log(`[api] TrySpecta API listening on http://localhost:${port}`);
  if (process.env.SWAGGER_ENABLED !== 'false') {
    console.log(
      `[api] OpenAPI / Swagger UI: http://localhost:${port}/${docsPath}`,
    );
  }
}
void bootstrap();
