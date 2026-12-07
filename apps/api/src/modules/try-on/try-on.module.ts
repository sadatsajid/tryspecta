import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { FalProvider } from '../../integrations/generation/fal.provider';
import { GenerationService } from '../../integrations/generation/generation.service';
import { GeminiProvider } from '../../integrations/generation/gemini.provider';
import { R2Service } from '../../integrations/storage/r2.service';
import { ProductAssetsModule } from '../product-assets/product-assets.module';
import { GeminiPhotoCheckProvider } from '../../integrations/vision/gemini-photo-check.provider';
import { GeminiResultCheckProvider } from '../../integrations/vision/gemini-result-check.provider';
import { PHOTO_CHECK_SERVICE } from '../../integrations/vision/photo-check.types';
import { RESULT_CHECK_SERVICE } from '../../integrations/vision/result-check.types';
import { PhotoScreeningService } from './photo-screening.service';
import { ResultQualityService } from './result-quality.service';
import { ServerValidatorService } from './server-validator';
import { TryOnController } from './try-on.controller';
import { TryOnJobQueue } from './try-on-job.queue';
import { TryOnService } from './try-on.service';
import { TryOnWorker } from './try-on.worker';

@Module({
  imports: [PrismaModule, ProductAssetsModule],
  controllers: [TryOnController],
  providers: [
    TryOnService,
    TryOnJobQueue,
    TryOnWorker,
    ServerValidatorService,
    PhotoScreeningService,
    { provide: PHOTO_CHECK_SERVICE, useClass: GeminiPhotoCheckProvider },
    ResultQualityService,
    { provide: RESULT_CHECK_SERVICE, useClass: GeminiResultCheckProvider },
    R2Service,
    GenerationService,
    GeminiProvider,
    FalProvider,
  ],
  exports: [TryOnService, TryOnWorker],
})
export class TryOnModule {}
