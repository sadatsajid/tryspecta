import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { FalProvider } from '../../integrations/generation/fal.provider';
import { GenerationService } from '../../integrations/generation/generation.service';
import { GeminiProvider } from '../../integrations/generation/gemini.provider';
import { R2Service } from '../../integrations/storage/r2.service';
import { ProductAssetsModule } from '../product-assets/product-assets.module';
import { ServerValidatorService } from './server-validator';
import { TryOnController } from './try-on.controller';
import { TryOnService } from './try-on.service';

@Module({
  imports: [PrismaModule, ProductAssetsModule],
  controllers: [TryOnController],
  providers: [
    TryOnService,
    ServerValidatorService,
    R2Service,
    GenerationService,
    GeminiProvider,
    FalProvider,
  ],
  exports: [TryOnService],
})
export class TryOnModule {}
