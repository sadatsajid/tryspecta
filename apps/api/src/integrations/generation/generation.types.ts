export interface GenerationImageInput {
  buffer: Buffer;
  mimeType: string;
}

export interface TryOnGenerationInput {
  jobId: string;
  sourceImage: GenerationImageInput;
  productImage: GenerationImageInput;
  prompt: string;
}

export interface TryOnGenerationResult {
  providerJobId: string;
  latencyMs: number;
  resultBuffer: Buffer;
}

export interface ITryOnGenerationService {
  readonly name: string;
  generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult>;
}
