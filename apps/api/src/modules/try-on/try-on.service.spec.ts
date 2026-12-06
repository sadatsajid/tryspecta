import { Logger } from '@nestjs/common';
import sharp from 'sharp';
import { GenerationProviderError } from '../../integrations/generation/generation.types';
import type { GenerationService } from '../../integrations/generation/generation.service';
import type { R2Service } from '../../integrations/storage/r2.service';
import type { PrismaService } from '../../prisma/prisma.service';
import type { ProductAssetsService } from '../product-assets/product-assets.service';
import { ServerValidatorService } from './server-validator';
import { TRY_ON_PROMPT_TEMPLATE, derivePromptVersion } from './try-on.prompt';
import { TryOnService } from './try-on.service';

const JOB_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const PRODUCT_ID = '33333333-3333-4333-8333-333333333333';
const SOURCE_IMAGE_ID = '44444444-4444-4444-8444-444444444444';

async function makeImage(format: 'png' | 'jpeg', size = 512): Promise<Buffer> {
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 3,
      background: { r: 200, g: 180, b: 160 },
    },
  })
    .toFormat(format)
    .toBuffer();
}

function buildJob() {
  return {
    id: JOB_ID,
    userId: USER_ID,
    productId: PRODUCT_ID,
    sourceImageId: SOURCE_IMAGE_ID,
    sourceObjectKey: null,
    status: 'processing',
    product: { slug: 'aviator', name: 'Aviator' },
    sourceImage: {
      id: SOURCE_IMAGE_ID,
      objectKey: 'try-on/source/u/s.webp',
      contentHash: 'hash',
      mimeType: 'image/webp',
    },
  };
}

interface Harness {
  service: TryOnService;
  prisma: {
    tryOnJob: {
      updateMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    tryOnResult: { create: jest.Mock };
    tryOnSourceImage: { update: jest.Mock };
    user: { update: jest.Mock };
    $transaction: jest.Mock;
  };
  r2: {
    getObject: jest.Mock;
    putObject: jest.Mock;
    deleteObject: jest.Mock;
    buildResultObjectKey: jest.Mock;
  };
  generation: { name: string; model: string; generate: jest.Mock };
  completeUpdateCount: { value: number };
}

function createHarness(): Harness {
  const completeUpdateCount = { value: 1 };
  const prisma: Harness['prisma'] = {
    tryOnJob: {
      // First call claims pending -> processing, second completes processing -> done.
      updateMany: jest.fn(({ where }: { where: { status: string } }) =>
        Promise.resolve({
          count: where.status === 'pending' ? 1 : completeUpdateCount.value,
        }),
      ),
      findUnique: jest.fn(({ select }: { select?: unknown }) =>
        Promise.resolve(
          select
            ? { id: JOB_ID, userId: USER_ID, status: 'processing' }
            : buildJob(),
        ),
      ),
      update: jest.fn(() => Promise.resolve({})),
    },
    tryOnResult: { create: jest.fn(() => Promise.resolve({})) },
    tryOnSourceImage: { update: jest.fn(() => Promise.resolve({})) },
    user: { update: jest.fn(() => Promise.resolve({})) },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation(
    (fn: (tx: Harness['prisma']) => Promise<unknown>) => fn(prisma),
  );

  const r2: Harness['r2'] = {
    getObject: jest.fn(async () => ({
      buffer: await makeImage('png', 900),
      contentType: 'image/webp',
    })),
    putObject: jest.fn(() => Promise.resolve()),
    deleteObject: jest.fn(() => Promise.resolve()),
    buildResultObjectKey: jest.fn(
      (userId: string, resultId: string, mimeType: string) =>
        `try-on/results/${userId}/${resultId}.${mimeType.split('/')[1]}`,
    ),
  };

  const generation: Harness['generation'] = {
    name: 'gemini',
    model: 'gemini-2.5-flash-image',
    generate: jest.fn(async () => ({
      providerJobId: 'provider-1',
      latencyMs: 1200,
      resultBuffer: await makeImage('png'),
      resultMimeType: 'image/png',
    })),
  };

  const productAssets = {
    getApprovedAssetForProduct: jest.fn(() =>
      Promise.resolve({
        overlayUrl: 'https://assets.example.test/aviator.png',
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      }),
    ),
  };

  const service = new TryOnService(
    prisma as unknown as PrismaService,
    productAssets as unknown as ProductAssetsService,
    generation as unknown as GenerationService,
    r2 as unknown as R2Service,
    new ServerValidatorService(),
  );

  return { service, prisma, r2, generation, completeUpdateCount };
}

function runJob(service: TryOnService): Promise<void> {
  return service['processJob'](JOB_ID);
}

function failedUpdate(prisma: Harness['prisma']) {
  return prisma.tryOnJob.update.mock.calls
    .map(([args]) => args as { data: Record<string, unknown> })
    .find(
      (args) =>
        args.data.status === 'failed' || args.data.status === 'rejected',
    );
}

describe('TryOnService.processJob', () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    // Failures are logged on purpose; keep test output readable.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const productImage = await makeImage('png', 400);
    global.fetch = jest.fn(() =>
      Promise.resolve(
        new Response(new Uint8Array(productImage), {
          status: 200,
          headers: { 'content-type': 'image/png' },
        }),
      ),
    ) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('records a result and marks the job done on success', async () => {
    const { service, prisma, r2 } = createHarness();

    await runJob(service);

    expect(prisma.tryOnResult.create).toHaveBeenCalledTimes(1);
    expect(r2.putObject).toHaveBeenCalledWith(
      expect.stringMatching(/\.png$/),
      expect.any(Buffer),
      'image/png',
    );
    expect(failedUpdate(prisma)).toBeUndefined();
  });

  it('does nothing when the job is no longer pending', async () => {
    const { service, prisma, generation } = createHarness();
    prisma.tryOnJob.updateMany.mockResolvedValueOnce({ count: 0 });

    await runJob(service);

    expect(generation.generate).not.toHaveBeenCalled();
    expect(prisma.tryOnJob.findUnique).not.toHaveBeenCalled();
  });

  it('discards a late result when the job was already failed and refunded', async () => {
    const { service, prisma, r2, completeUpdateCount } = createHarness();
    completeUpdateCount.value = 0;

    await runJob(service);

    expect(prisma.tryOnResult.create).not.toHaveBeenCalled();
    const [[uploadedKey]] = r2.putObject.mock.calls as [
      string,
      Buffer,
      string,
    ][];
    expect(r2.deleteObject).toHaveBeenCalledWith(uploadedKey);
    // No second refund or status change.
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(failedUpdate(prisma)).toBeUndefined();
  });

  it('labels a provider "no image" failure as failed, not rejected', async () => {
    const { service, prisma, generation } = createHarness();
    generation.generate.mockRejectedValueOnce(
      new GenerationProviderError(
        'gemini',
        'refused',
        'completed without an image (SAFETY)',
      ),
    );

    await runJob(service);

    const update = failedUpdate(prisma);
    expect(update?.data).toMatchObject({
      status: 'failed',
      failureCode: 'provider_refused',
    });
    expect(update?.data.failureReason).not.toMatch(/SAFETY|gemini/i);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { tryOnCreditsRemaining: { increment: 1 } },
      }),
    );
  });

  it('maps a provider timeout to provider_timeout and refunds', async () => {
    const { service, prisma, generation } = createHarness();
    generation.generate.mockRejectedValueOnce(
      new GenerationProviderError('gemini', 'timeout', 'no response'),
    );

    await runJob(service);

    expect(failedUpdate(prisma)?.data).toMatchObject({
      status: 'failed',
      failureCode: 'provider_timeout',
    });
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
  });

  it('maps an unexpected error to internal_error without leaking its text', async () => {
    const { service, prisma, generation } = createHarness();
    generation.generate.mockRejectedValueOnce(
      new Error('upload photo image secret-internal-detail'),
    );

    await runJob(service);

    const update = failedUpdate(prisma);
    expect(update?.data).toMatchObject({
      status: 'failed',
      failureCode: 'internal_error',
    });
    expect(update?.data.failureReason).not.toContain('secret-internal-detail');
  });

  it('stores a JPEG result as .jpg with image/jpeg even if the provider claims PNG', async () => {
    const { service, r2, generation } = createHarness();
    generation.generate.mockResolvedValueOnce({
      providerJobId: 'provider-2',
      latencyMs: 900,
      resultBuffer: await makeImage('jpeg'),
      resultMimeType: 'image/png',
    });

    await runJob(service);

    expect(r2.buildResultObjectKey).toHaveBeenCalledWith(
      USER_ID,
      expect.any(String),
      'image/jpeg',
    );
    expect(r2.putObject).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Buffer),
      'image/jpeg',
    );
  });

  it('fails with invalid_output when the result is not an image', async () => {
    const { service, prisma, r2, generation } = createHarness();
    generation.generate.mockResolvedValueOnce({
      providerJobId: 'provider-3',
      latencyMs: 900,
      resultBuffer: Buffer.from('not an image'),
      resultMimeType: 'image/png',
    });

    await runJob(service);

    expect(r2.putObject).not.toHaveBeenCalled();
    expect(failedUpdate(prisma)?.data).toMatchObject({
      status: 'failed',
      failureCode: 'invalid_output',
    });
  });

  it('fails with asset_unavailable when the product image cannot be fetched', async () => {
    const { service, prisma, generation } = createHarness();
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      new Response('missing', { status: 404 }),
    );

    await runJob(service);

    expect(generation.generate).not.toHaveBeenCalled();
    expect(failedUpdate(prisma)?.data).toMatchObject({
      status: 'failed',
      failureCode: 'asset_unavailable',
    });
  });
});

describe('TryOnService cache key', () => {
  it('changes when the provider model changes', () => {
    const { service } = createHarness();
    const base = {
      sourceImageContentHash: 'hash',
      productId: PRODUCT_ID,
      assetVersion: '2026-01-01T00:00:00.000Z',
      providerName: 'gemini',
    };

    expect(
      service['buildCacheKey']({ ...base, providerModel: 'model-a' }),
    ).not.toBe(service['buildCacheKey']({ ...base, providerModel: 'model-b' }));
  });
});

describe('derivePromptVersion', () => {
  it('changes whenever the prompt template changes', () => {
    const current = derivePromptVersion(TRY_ON_PROMPT_TEMPLATE);

    expect(derivePromptVersion(TRY_ON_PROMPT_TEMPLATE)).toBe(current);
    expect(
      derivePromptVersion(`${TRY_ON_PROMPT_TEMPLATE} Extra rule.`),
    ).not.toBe(current);
  });
});
