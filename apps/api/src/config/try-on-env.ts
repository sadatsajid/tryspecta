export class TryOnConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TryOnConfigError';
  }
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new TryOnConfigError(`${name} is required`);
  }

  return value;
}

export function readTryOnProvider(): 'gemini' | 'fal' {
  const provider = process.env.TRYON_PROVIDER?.trim().toLowerCase();

  if (provider === 'fal') {
    return 'fal';
  }

  return 'gemini';
}

export function readGeminiApiKey(): string {
  return readRequiredEnv('GEMINI_API_KEY');
}

export function readGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash-image';
}

export function readFalApiKey(): string {
  return readRequiredEnv('FAL_API_KEY');
}

export function readFalEndpointUrl(): string {
  return readRequiredEnv('FAL_ENDPOINT_URL');
}

export function readR2Config(): {
  accountId: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
} {
  return {
    accountId: readRequiredEnv('R2_ACCOUNT_ID'),
    bucketName: readRequiredEnv('R2_BUCKET_NAME'),
    accessKeyId: readRequiredEnv('R2_ACCESS_KEY_ID'),
    secretAccessKey: readRequiredEnv('R2_SECRET_ACCESS_KEY'),
  };
}
