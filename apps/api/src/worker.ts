import './init-env';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { TryOnModule } from './modules/try-on/try-on.module';
import { TryOnWorker } from './modules/try-on/try-on.worker';

/**
 * Worker process: runs try-on jobs from the job table. Shares the API's code
 * and database; run any number of these alongside the API.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(TryOnModule);
  // SIGTERM / SIGINT drain running jobs before the process exits.
  app.enableShutdownHooks();
  app.get(TryOnWorker).start();
}

bootstrap().catch((error: unknown) => {
  new Logger('Worker').error(
    'Try-on worker failed to start',
    error instanceof Error ? error.stack : String(error),
  );
  process.exit(1);
});
