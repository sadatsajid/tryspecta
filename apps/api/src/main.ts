import './init-env';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { readInlineWorkerEnabled } from './config/try-on-env';
import { TryOnWorker } from './modules/try-on/try-on.worker';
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
  app.enableShutdownHooks();
  const port = Number(process.env.PORT || 3001);
  await app.listen(port);
  const docsPath = (process.env.SWAGGER_PATH || 'docs').replace(/^\/+/, '');
  console.log(`[api] TrySpecta API listening on http://localhost:${port}`);
  if (readInlineWorkerEnabled()) {
    app.get(TryOnWorker).start();
    console.log('[api] Running try-on jobs in this process');
  } else {
    console.log(
      '[api] Try-on jobs run in the worker process (pnpm --filter @repo/api dev:worker). Set TRYON_INLINE_WORKER=true to run them in the API instead.',
    );
  }
  if (process.env.SWAGGER_ENABLED !== 'false') {
    console.log(
      `[api] OpenAPI / Swagger UI: http://localhost:${port}/${docsPath}`,
    );
  }
}
void bootstrap();
