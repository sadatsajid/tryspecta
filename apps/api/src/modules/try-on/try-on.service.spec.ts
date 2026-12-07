import {
  ConflictException,
  HttpException,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TRY_ON_CONSENT_VERSION } from '@repo/types';
import sharp from 'sharp';
import { GenerationProviderError } from '../../integrations/generation/generation.types';
import type { GenerationService } from '../../integrations/generation/generation.service';
import type { R2Service } from '../../integrations/storage/r2.service';
import type { PrismaService } from '../../prisma/prisma.service';
import {
  PhotoCheckUnavailableError,
  type IPhotoCheckService,
  type PhotoCheckResult,
} from '../../integrations/vision/photo-check.types';
import type { ProductAssetsService } from '../product-assets/product-assets.service';
import {
  ResultCheckUnavailableError,
  type IResultCheckService,
  type ResultCheckResult,
} from '../../integrations/vision/result-check.types';
import { PhotoScreeningService } from './photo-screening.service';
import { ResultQualityService } from './result-quality.service';
import { ServerValidatorService } from './server-validator';
import { TRY_ON_PROMPT_TEMPLATE, derivePromptVersion } from './try-on.prompt';
import { TRY_ON_JOB_MAX_ATTEMPTS, TryOnJobQueue } from './try-on-job.queue';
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

function buildJob(overrides: Record<string, unknown> = {}) {
  return {
    id: JOB_ID,
    userId: USER_ID,
    productId: PRODUCT_ID,
    sourceImageId: SOURCE_IMAGE_ID,
    sourceObjectKey: null as string | null,
    status: 'processing',
    attemptCount: TRY_ON_JOB_MAX_ATTEMPTS,
    product: { slug: 'aviator', name: 'Aviator' },
    sourceImage: {
      id: SOURCE_IMAGE_ID,
      objectKey: 'try-on/source/u/s.webp',
      contentHash: 'hash',
      mimeType: 'image/webp',
    },
    ...overrides,
  };
}

interface Harness {
  service: TryOnService;
  prisma: {
    tryOnJob: {
      updateMany: jest.Mock;
      findUnique: jest.Mock;
      findUniqueOrThrow: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    tryOnResult: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    tryOnSourceImage: {
      update: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      count: jest.Mock;
    };
    user: { update: jest.Mock; findUnique: jest.Mock };
    $transaction: jest.Mock;
  };
  r2: {
    getObject: jest.Mock;
    putObject: jest.Mock;
    deleteObject: jest.Mock;
    buildResultObjectKey: jest.Mock;
    isAllowedRawObjectKeyForUser: jest.Mock;
    buildSourceImageObjectKey: jest.Mock;
    buildSourceImageThumbnailObjectKey: jest.Mock;
    createSignedReadUrl: jest.Mock;
  };
  generation: { name: string; model: string; generate: jest.Mock };
  photoCheck: { name: string; version: string; check: jest.Mock };
  resultCheck: { name: string; version: string; check: jest.Mock };
  screening: PhotoScreeningService;
  completeUpdateCount: { value: number };
}

const PASSING_CHECK: PhotoCheckResult = {
  faceCount: 1,
  primaryFaceFrontal: true,
  eyesVisible: true,
  wearingGlasses: false,
  unsafeContent: false,
};

const PASSING_RESULT: ResultCheckResult = {
  samePerson: true,
  eyewearPresent: true,
  frameMatchesProduct: true,
  naturalLooking: true,
  overallRating: 5,
};

const FAILING_RESULT: ResultCheckResult = {
  ...PASSING_RESULT,
  samePerson: false,
  overallRating: 2,
};

function buildSourceImageRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SOURCE_IMAGE_ID,
    userId: USER_ID,
    objectKey: 'try-on/source/u/s.webp',
    thumbnailObjectKey: 'try-on/source/u/s-thumb.webp',
    contentHash: 'hash',
    mimeType: 'image/webp',
    width: 900,
    height: 900,
    sizeBytes: 1000,
    consentVersion: TRY_ON_CONSENT_VERSION,
    isDefault: true,
    checkVersion: null as string | null,
    checkedAt: null,
    checkWarnings: [] as string[],
    lastUsedAt: new Date(),
    createdAt: new Date(),
    ...overrides,
  };
}

function createHarness(): Harness {
  const completeUpdateCount = { value: 1 };
  const prisma: Harness['prisma'] = {
    tryOnJob: {
      // Completing (-> done) succeeds unless a test says the attempt lost the
      // job; failing and requeueing always succeed.
      updateMany: jest.fn(({ data }: { data: { status: string } }) =>
        Promise.resolve({
          count: data.status === 'done' ? completeUpdateCount.value : 1,
        }),
      ),
      findUnique: jest.fn(() => Promise.resolve(buildJob())),
      findUniqueOrThrow: jest.fn(() =>
        Promise.resolve({ userId: USER_ID, sourceObjectKey: null }),
      ),
      findFirst: jest.fn(() => Promise.resolve(null)),
      findMany: jest.fn(() => Promise.resolve([])),
      create: jest.fn(() => Promise.resolve({ id: JOB_ID })),
      update: jest.fn(() => Promise.resolve({})),
    },
    tryOnResult: {
      create: jest.fn(() => Promise.resolve({})),
      findUnique: jest.fn(() => Promise.resolve(null)),
      update: jest.fn(() => Promise.resolve({})),
    },
    tryOnSourceImage: {
      update: jest.fn(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve(buildSourceImageRow(data)),
      ),
      findUnique: jest.fn(() => Promise.resolve(null)),
      findFirst: jest.fn(() => Promise.resolve(buildSourceImageRow())),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve(buildSourceImageRow(data)),
      ),
      count: jest.fn(() => Promise.resolve(0)),
    },
    user: {
      update: jest.fn(() => Promise.resolve({})),
      findUnique: jest.fn(() => Promise.resolve({ tryOnCreditsRemaining: 5 })),
    },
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
    isAllowedRawObjectKeyForUser: jest.fn(() => true),
    buildSourceImageObjectKey: jest.fn(
      (userId: string, id: string) => `try-on/source/${userId}/${id}.webp`,
    ),
    buildSourceImageThumbnailObjectKey: jest.fn(
      (userId: string, id: string) =>
        `try-on/source/${userId}/${id}-thumb.webp`,
    ),
    createSignedReadUrl: jest.fn(
      (key: string) => `https://r2.example.test/${key}`,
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

  const photoCheck: Harness['photoCheck'] = {
    name: 'fake',
    version: 'fake-v1',
    check: jest.fn(() => Promise.resolve(PASSING_CHECK)),
  };
  const screening = new PhotoScreeningService(
    photoCheck as unknown as IPhotoCheckService,
  );

  const resultCheck: Harness['resultCheck'] = {
    name: 'fake',
    version: 'fake-result-v1',
    check: jest.fn(() => Promise.resolve(PASSING_RESULT)),
  };

  const service = new TryOnService(
    prisma as unknown as PrismaService,
    productAssets as unknown as ProductAssetsService,
    generation as unknown as GenerationService,
    r2 as unknown as R2Service,
    new ServerValidatorService(),
    screening,
    new ResultQualityService(resultCheck as unknown as IResultCheckService),
    new TryOnJobQueue(prisma as unknown as PrismaService),
  );

  return {
    service,
    prisma,
    r2,
    generation,
    photoCheck,
    resultCheck,
    screening,
    completeUpdateCount,
  };
}

/**
 * Runs the job as its final attempt by default, so a failure ends the job.
 * Retry behaviour is tested with an earlier attempt.
 */
function runJob(
  service: TryOnService,
  attempt = TRY_ON_JOB_MAX_ATTEMPTS,
): Promise<void> {
  return service.runClaimedJob({ id: JOB_ID, attempt });
}

function failedUpdate(prisma: Harness['prisma']) {
  return prisma.tryOnJob.updateMany.mock.calls
    .map(([args]) => args as { data: Record<string, unknown> })
    .find(
      (args) =>
        args.data.status === 'failed' || args.data.status === 'rejected',
    );
}

describe('TryOnService.runClaimedJob', () => {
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

  it.each([
    ['the job already finished', { status: 'failed' }],
    [
      'a newer attempt owns the job',
      { attemptCount: TRY_ON_JOB_MAX_ATTEMPTS + 1 },
    ],
  ])('does nothing when %s', async (_, overrides) => {
    const { service, prisma, generation } = createHarness();
    prisma.tryOnJob.findUnique.mockResolvedValueOnce(buildJob(overrides));

    await runJob(service);

    expect(generation.generate).not.toHaveBeenCalled();
    expect(prisma.tryOnJob.updateMany).not.toHaveBeenCalled();
  });

  it('completes only if the attempt still owns the job', async () => {
    const { service, prisma } = createHarness();

    await runJob(service);

    expect(prisma.tryOnJob.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: JOB_ID,
          status: 'processing',
          attemptCount: TRY_ON_JOB_MAX_ATTEMPTS,
        },
      }),
    );
  });

  it('retries a temporary failure later without refunding', async () => {
    const { service, prisma, generation } = createHarness();
    prisma.tryOnJob.findUnique.mockResolvedValueOnce(
      buildJob({ attemptCount: 1 }),
    );
    generation.generate.mockRejectedValueOnce(
      new GenerationProviderError('gemini', 'unavailable', 'HTTP 503'),
    );
    const before = Date.now();

    await runJob(service, 1);

    const [[requeue]] = prisma.tryOnJob.updateMany.mock.calls as [
      [{ where: unknown; data: { status: string; runAfter: Date } }],
    ];
    expect(requeue.where).toEqual({
      id: JOB_ID,
      status: 'processing',
      attemptCount: 1,
    });
    expect(requeue.data.status).toBe('pending');
    expect(requeue.data.runAfter.getTime()).toBeGreaterThanOrEqual(
      before + 15_000,
    );
    expect(failedUpdate(prisma)).toBeUndefined();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('fails a permanent failure on the first attempt', async () => {
    const { service, prisma, generation } = createHarness();
    prisma.tryOnJob.findUnique.mockResolvedValueOnce(
      buildJob({ attemptCount: 1 }),
    );
    generation.generate.mockRejectedValueOnce(
      new GenerationProviderError('gemini', 'refused', 'blocked'),
    );

    await runJob(service, 1);

    expect(failedUpdate(prisma)?.data).toMatchObject({
      status: 'failed',
      failureCode: 'provider_refused',
    });
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
  });

  it('keeps a legacy raw upload while the job can still retry', async () => {
    const { service, prisma, r2, generation } = createHarness();
    prisma.tryOnJob.findUnique.mockResolvedValueOnce(
      buildJob({
        attemptCount: 1,
        sourceImageId: null,
        sourceImage: null,
        sourceObjectKey: 'try-on/raw/u/upload.png',
      }),
    );
    r2.getObject.mockResolvedValueOnce({
      buffer: await makeImage('png', 900),
      contentType: 'image/png',
    });
    generation.generate.mockRejectedValueOnce(
      new GenerationProviderError('gemini', 'timeout', 'slow'),
    );

    await runJob(service, 1);

    expect(r2.deleteObject).not.toHaveBeenCalledWith('try-on/raw/u/upload.png');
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
    // No refund or status change: whoever took the job over owns it.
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

  it('maps a provider timeout on the final attempt to provider_timeout and refunds', async () => {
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

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the call to throw');
}

function errorCode(error: unknown): unknown {
  return error instanceof HttpException
    ? (error.getResponse() as { code?: string }).code
    : undefined;
}

describe('TryOnService photo screening', () => {
  const RAW_KEY = `try-on/raw/${USER_ID}/upload.png`;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function upload(
    service: TryOnService,
    consentVersion = TRY_ON_CONSENT_VERSION,
  ) {
    return service.createSourceImage(USER_ID, {
      objectKey: RAW_KEY,
      consentVersion,
    });
  }

  it('rejects a group photo before storing anything', async () => {
    const { service, prisma, r2, photoCheck } = createHarness();
    photoCheck.check.mockResolvedValueOnce({ ...PASSING_CHECK, faceCount: 2 });

    const error = await captureError(upload(service));

    expect(error).toBeInstanceOf(UnprocessableEntityException);
    expect(errorCode(error)).toBe('multiple_faces');
    expect(r2.putObject).not.toHaveBeenCalled();
    expect(prisma.tryOnSourceImage.create).not.toHaveBeenCalled();
    expect(r2.deleteObject).toHaveBeenCalledWith(RAW_KEY);
  });

  it('fails closed with 503 when the checker is down', async () => {
    const { service, prisma, r2, photoCheck } = createHarness();
    photoCheck.check.mockRejectedValueOnce(
      new PhotoCheckUnavailableError('fake', 'timeout'),
    );

    const error = await captureError(upload(service));

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect(errorCode(error)).toBe('check_unavailable');
    expect(r2.putObject).not.toHaveBeenCalled();
    expect(prisma.tryOnSourceImage.create).not.toHaveBeenCalled();
  });

  it('stores a passing photo with its screening version and warnings', async () => {
    const { service, prisma, photoCheck, screening } = createHarness();
    photoCheck.check.mockResolvedValueOnce({
      ...PASSING_CHECK,
      wearingGlasses: true,
    });

    const response = await upload(service);

    expect(prisma.tryOnSourceImage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          checkVersion: screening.currentVersion,
          checkWarnings: ['wearing_glasses'],
          consentVersion: TRY_ON_CONSENT_VERSION,
        }) as unknown,
      }),
    );
    expect(response.sourceImage.warnings).toEqual(['wearing_glasses']);
  });

  it('does not re-check a duplicate photo already screened under the current version', async () => {
    const { service, prisma, photoCheck, screening } = createHarness();
    prisma.tryOnSourceImage.findUnique.mockResolvedValueOnce(
      buildSourceImageRow({ checkVersion: screening.currentVersion }),
    );

    const response = await upload(service);

    expect(response.deduplicated).toBe(true);
    expect(photoCheck.check).not.toHaveBeenCalled();
  });

  it('re-checks a duplicate photo screened under an older version', async () => {
    const { service, prisma, photoCheck, screening } = createHarness();
    prisma.tryOnSourceImage.findUnique.mockResolvedValueOnce(
      buildSourceImageRow({ checkVersion: 'old-version' }),
    );

    await upload(service);

    expect(photoCheck.check).toHaveBeenCalledTimes(1);
    expect(prisma.tryOnSourceImage.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          checkVersion: screening.currentVersion,
        }) as unknown,
      }),
    );
  });

  it('rejects an outdated consent version without reading the upload', async () => {
    const { service, r2 } = createHarness();

    const error = await captureError(upload(service, 'v1'));

    expect(error).toBeInstanceOf(ConflictException);
    expect(errorCode(error)).toBe('consent_outdated');
    expect(r2.getObject).not.toHaveBeenCalled();
    expect(r2.deleteObject).toHaveBeenCalledWith(RAW_KEY);
  });

  describe('initiate', () => {
    function initiate(service: TryOnService) {
      return service.initiate(USER_ID, {
        productId: PRODUCT_ID,
        sourceImageId: SOURCE_IMAGE_ID,
        consentVersion: TRY_ON_CONSENT_VERSION,
      });
    }

    it('screens an unscreened saved photo and rejects it before serving a cached result or spending a credit', async () => {
      const { service, prisma, photoCheck } = createHarness();
      photoCheck.check.mockResolvedValueOnce({
        ...PASSING_CHECK,
        faceCount: 0,
      });

      const error = await captureError(initiate(service));

      expect(errorCode(error)).toBe('no_face');
      expect(prisma.tryOnResult.findUnique).not.toHaveBeenCalled();
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('skips the check for a photo screened under the current version', async () => {
      const { service, prisma, photoCheck, screening } = createHarness();
      prisma.tryOnSourceImage.findFirst.mockResolvedValueOnce(
        buildSourceImageRow({ checkVersion: screening.currentVersion }),
      );
      prisma.tryOnResult.findUnique.mockResolvedValueOnce({
        id: 'result-1',
        productId: PRODUCT_ID,
        resultObjectKey: 'try-on/results/r.png',
        createdAt: new Date(),
        product: { slug: 'aviator', name: 'Aviator' },
        sourceImage: null,
      });

      const response = await initiate(service);

      expect(photoCheck.check).not.toHaveBeenCalled();
      expect(response.status).toBe('done');
    });
  });
});

describe('TryOnService result quality check', () => {
  const originalFetch = global.fetch;
  const originalMode = process.env.TRYON_RESULT_CHECK;

  function storedResult(prisma: Harness['prisma']) {
    const [[args]] = prisma.tryOnResult.create.mock.calls as [
      [{ data: Record<string, unknown> }],
    ];
    return args.data;
  }

  beforeEach(async () => {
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
    if (originalMode === undefined) {
      delete process.env.TRYON_RESULT_CHECK;
    } else {
      process.env.TRYON_RESULT_CHECK = originalMode;
    }
    jest.restoreAllMocks();
  });

  it('defaults to shadow: stores a failing verdict without blocking or regenerating', async () => {
    delete process.env.TRYON_RESULT_CHECK;
    const { service, prisma, generation, resultCheck } = createHarness();
    resultCheck.check.mockResolvedValueOnce(FAILING_RESULT);

    await runJob(service);

    expect(generation.generate).toHaveBeenCalledTimes(1);
    expect(failedUpdate(prisma)).toBeUndefined();
    expect(storedResult(prisma)).toMatchObject({
      qualityVerdict: 'fail',
      qualityRating: 2,
      qualityIssues: ['face_changed'],
      qualityCheckVersion: 'fake-result-v1.r1',
    });
  });

  it('passes the selfie, product and result to the checker', async () => {
    const { service, resultCheck } = createHarness();

    await runJob(service);

    const [[input]] = resultCheck.check.mock.calls as [
      [{ source: { mimeType: string }; result: { mimeType: string } }],
    ];
    expect(input.source.mimeType).toBe('image/webp');
    expect(input.result.mimeType).toBe('image/png');
  });

  it('enforce: regenerates once and keeps the second result if it passes', async () => {
    process.env.TRYON_RESULT_CHECK = 'enforce';
    const { service, prisma, generation, resultCheck } = createHarness();
    resultCheck.check
      .mockResolvedValueOnce(FAILING_RESULT)
      .mockResolvedValueOnce(PASSING_RESULT);

    await runJob(service);

    expect(generation.generate).toHaveBeenCalledTimes(2);
    expect(failedUpdate(prisma)).toBeUndefined();
    expect(storedResult(prisma)).toMatchObject({ qualityVerdict: 'pass' });
  });

  it('enforce: fails with quality_check_failed and refunds after a second failure', async () => {
    process.env.TRYON_RESULT_CHECK = 'enforce';
    const { service, prisma, r2, generation, resultCheck } = createHarness();
    resultCheck.check.mockResolvedValue(FAILING_RESULT);

    await runJob(service);

    expect(generation.generate).toHaveBeenCalledTimes(2);
    expect(r2.putObject).not.toHaveBeenCalled();
    expect(prisma.tryOnResult.create).not.toHaveBeenCalled();
    expect(failedUpdate(prisma)?.data).toMatchObject({
      status: 'failed',
      failureCode: 'quality_check_failed',
    });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { tryOnCreditsRemaining: { increment: 1 } },
      }),
    );
  });

  it.each(['shadow', 'enforce'])(
    '%s: never blocks when the checker is unavailable',
    async (mode) => {
      process.env.TRYON_RESULT_CHECK = mode;
      const { service, prisma, generation, resultCheck } = createHarness();
      resultCheck.check.mockRejectedValue(
        new ResultCheckUnavailableError('fake', 'HTTP 503'),
      );

      await runJob(service);

      expect(generation.generate).toHaveBeenCalledTimes(1);
      expect(failedUpdate(prisma)).toBeUndefined();
      expect(storedResult(prisma)).toMatchObject({
        qualityVerdict: 'unavailable',
        qualityRating: null,
      });
    },
  );

  it('off: skips the check and stores no verdict', async () => {
    process.env.TRYON_RESULT_CHECK = 'off';
    const { service, prisma, resultCheck } = createHarness();

    await runJob(service);

    expect(resultCheck.check).not.toHaveBeenCalled();
    expect(storedResult(prisma)).toMatchObject({
      qualityVerdict: null,
      qualityRating: null,
      qualityIssues: [],
      qualityCheckVersion: null,
    });
  });

  it('rejects an invalid mode instead of silently picking one', async () => {
    process.env.TRYON_RESULT_CHECK = 'strict';
    const { service, prisma, generation } = createHarness();

    await runJob(service);

    expect(generation.generate).not.toHaveBeenCalled();
    expect(failedUpdate(prisma)?.data).toMatchObject({
      failureCode: 'internal_error',
    });
  });

  it('supersedes an existing result with the same cache key instead of colliding', async () => {
    const { service, prisma } = createHarness();
    prisma.tryOnResult.findUnique.mockResolvedValueOnce({ id: 'old-result' });

    await runJob(service);

    expect(prisma.tryOnResult.update).toHaveBeenCalledWith({
      where: { id: 'old-result' },
      data: { cacheKey: 'replaced:old-result' },
    });
    expect(prisma.tryOnResult.create).toHaveBeenCalledTimes(1);
  });

  describe('initiate cache', () => {
    function cachedRow(qualityVerdict: string | null) {
      return {
        id: 'result-1',
        productId: PRODUCT_ID,
        resultObjectKey: 'try-on/results/r.png',
        qualityVerdict,
        createdAt: new Date(),
        product: { slug: 'aviator', name: 'Aviator' },
        sourceImage: null,
      };
    }

    function initiateWith(verdict: string | null) {
      const harness = createHarness();
      harness.prisma.tryOnSourceImage.findFirst.mockResolvedValueOnce(
        buildSourceImageRow({ checkVersion: harness.screening.currentVersion }),
      );
      harness.prisma.tryOnResult.findUnique.mockResolvedValueOnce(
        cachedRow(verdict),
      );
      return {
        harness,
        response: harness.service.initiate(USER_ID, {
          productId: PRODUCT_ID,
          sourceImageId: SOURCE_IMAGE_ID,
          consentVersion: TRY_ON_CONSENT_VERSION,
        }),
      };
    }

    it('enforce: does not serve a cached result that failed the check', async () => {
      process.env.TRYON_RESULT_CHECK = 'enforce';
      const { harness, response } = initiateWith('fail');

      expect((await response).status).toBe('pending');
      expect(harness.prisma.tryOnJob.create).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['shadow', 'fail'],
      ['enforce', 'pass'],
      ['enforce', 'unavailable'],
      ['enforce', null],
    ])('%s: serves a cached result with verdict %s', async (mode, verdict) => {
      process.env.TRYON_RESULT_CHECK = mode;
      const { harness, response } = initiateWith(verdict);

      expect((await response).status).toBe('done');
      expect(harness.prisma.tryOnJob.create).not.toHaveBeenCalled();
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

describe('TryOnService job queue integration', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('initiate only enqueues: nothing is generated in the API request', async () => {
    const harness = createHarness();
    harness.prisma.tryOnSourceImage.findFirst.mockResolvedValueOnce(
      buildSourceImageRow({ checkVersion: harness.screening.currentVersion }),
    );

    const response = await harness.service.initiate(USER_ID, {
      productId: PRODUCT_ID,
      sourceImageId: SOURCE_IMAGE_ID,
      consentVersion: TRY_ON_CONSENT_VERSION,
    });

    expect(response).toMatchObject({ jobId: JOB_ID, status: 'pending' });
    expect(harness.prisma.tryOnJob.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'pending' }) as unknown,
      }),
    );
    expect(harness.generation.generate).not.toHaveBeenCalled();
  });

  it('requeues an expired lease while attempts remain, and times out the last attempt', async () => {
    const harness = createHarness();
    harness.prisma.tryOnJob.findMany
      .mockResolvedValueOnce([
        { id: 'job-a', attemptCount: 1 },
        { id: 'job-b', attemptCount: TRY_ON_JOB_MAX_ATTEMPTS },
      ])
      .mockResolvedValueOnce([]);

    await harness.service.recoverStuckJobs();

    const updates = harness.prisma.tryOnJob.updateMany.mock.calls.map(
      ([args]) =>
        args as { where: { id: string }; data: Record<string, unknown> },
    );
    expect(updates).toEqual([
      expect.objectContaining({
        where: { id: 'job-a', status: 'processing', attemptCount: 1 },
        data: expect.objectContaining({ status: 'pending' }) as unknown,
      }),
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'job-b',
          attemptCount: TRY_ON_JOB_MAX_ATTEMPTS,
        }) as unknown,
        data: expect.objectContaining({
          status: 'failed',
          failureCode: 'timed_out',
        }) as unknown,
      }),
    ]);
    expect(harness.prisma.user.update).toHaveBeenCalledTimes(1);
  });

  it('getJob times out an overdue job so the user is never stuck without a worker', async () => {
    const harness = createHarness();
    harness.prisma.tryOnJob.findMany.mockResolvedValueOnce([{ id: JOB_ID }]);
    harness.prisma.tryOnJob.findFirst.mockResolvedValueOnce(null);

    await harness.service.getJob(USER_ID, JOB_ID).catch(() => undefined);

    expect(harness.prisma.tryOnJob.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: JOB_ID,
          userId: USER_ID,
        }) as unknown,
      }),
    );
    expect(failedUpdate(harness.prisma)?.data).toMatchObject({
      status: 'failed',
      failureCode: 'timed_out',
    });
  });
});
