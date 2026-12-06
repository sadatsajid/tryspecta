import { Injectable } from '@nestjs/common';
import { readTryOnProvider } from '../../config/try-on-env';
import { FalProvider } from './fal.provider';
import { GeminiProvider } from './gemini.provider';
import type {
  ITryOnGenerationService,
  TryOnGenerationInput,
  TryOnGenerationResult,
} from './generation.types';

@Injectable()
export class GenerationService implements ITryOnGenerationService {
  constructor(
    private readonly geminiProvider: GeminiProvider,
    private readonly falProvider: FalProvider,
  ) {}

  get name(): string {
    return this.resolveProvider().name;
  }

  get model(): string {
    return this.resolveProvider().model;
  }

  generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult> {
    return this.resolveProvider().generate(input);
  }

  private resolveProvider(): ITryOnGenerationService {
    return readTryOnProvider() === 'fal'
      ? this.falProvider
      : this.geminiProvider;
  }
}
