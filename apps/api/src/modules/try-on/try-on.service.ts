import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TRY_ON_CONSENT_VERSION } from '@repo/types';
import {
  TryOnFailureCodeSchema,
  TryOnPhotoWarningSchema,
} from '@repo/validators';
import type {
  CreateTryOnSourceImageResponse,
  CreateTryOnUploadUrlResponse,
  DeleteTryOnResultResponse,
  DeleteTryOnSourceImageResponse,
  InitiateTryOnResponse,
  SaveTryOnResponse,
  SavedTryOnsResponse,
  SetTryOnSourceImageDefaultResponse,
  TryOnJobResponse,
  TryOnResultSummary,
  TryOnResultsResponse,
  TryOnSourceImageSummary,
  TryOnSourceImagesResponse,
  TryOnErrorCode,
  TryOnPhotoWarning,
} from '@repo/types';
import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PrismaService } from '../../prisma/prisma.service';
import { GenerationService } from '../../integrations/generation/generation.service';
import { R2Service } from '../../integrations/storage/r2.service';
import { ProductAssetsService } from '../product-assets/product-assets.service';
import type {
  GenerationImageInput,
  TryOnGenerationResult,
} from '../../integrations/generation/generation.types';
import { PhotoScreeningService } from './photo-screening.service';
import {
  ResultQualityService,
  type ResultQualityAssessment,
} from './result-quality.service';
import { ServerValidatorService } from './server-validator';
import {
  TRY_ON_FAILURE_MESSAGES,
  TryOnJobNoLongerActiveError,
  TryOnRejectionError,
  TryOnSystemError,
  toTryOnSystemError,
} from './try-on.errors';
import {
  NORMALIZED_SOURCE_MIME_TYPE,
  detectResultMimeType,
  normalizeSourceImage,
} from './try-on.images';
import {
  TRY_ON_JOB_MAX_ATTEMPTS,
  TryOnJobQueue,
  type ClaimedTryOnJob,
} from './try-on-job.queue';
import { TRY_ON_PROMPT_VERSION, buildTryOnPrompt } from './try-on.prompt';

const PRODUCT_ASSET_FETCH_TIMEOUT_MS = 15_000;
const SOURCE_IMAGE_THUMBNAIL_SIZE = 320;
const SOURCE_IMAGE_THUMBNAIL_QUALITY = 88;

function hashBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

@Injectable()
export class TryOnService {
  private readonly logger = new Logger(TryOnService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly productAssetsService: ProductAssetsService,
    private readonly generationService: GenerationService,
    private readonly r2Service: R2Service,
    private readonly serverValidatorService: ServerValidatorService,
    private readonly photoScreeningService: PhotoScreeningService,
    private readonly resultQualityService: ResultQualityService,
    private readonly jobQueue: TryOnJobQueue,
  ) {}

  createUploadTarget(
    userId: string,
    mimeType: string,
  ): CreateTryOnUploadUrlResponse {
    return this.r2Service.createRawUploadTarget(userId, mimeType);
  }

  async createSourceImage(
    userId: string,
    input: {
      objectKey: string;
      consentVersion: string;
    },
  ): Promise<CreateTryOnSourceImageResponse> {
    if (!this.r2Service.isAllowedRawObjectKeyForUser(input.objectKey, userId)) {
      throw new ConflictException(
        'That upload key is not valid for this account',
      );
    }

    try {
      this.assertCurrentConsent(input.consentVersion);
      const rawObject = await this.r2Service.getObject(input.objectKey);
      await this.serverValidatorService.validate(rawObject.buffer);

      const normalized = await normalizeSourceImage(rawObject.buffer);

      const thumbnail = await sharp(normalized.data)
        .resize({
          width: SOURCE_IMAGE_THUMBNAIL_SIZE,
          height: SOURCE_IMAGE_THUMBNAIL_SIZE,
          fit: 'cover',
          position: 'attention',
        })
        .webp({ quality: SOURCE_IMAGE_THUMBNAIL_QUALITY })
        .toBuffer({ resolveWithObject: true });

      const contentHash = hashBuffer(normalized.data);
      const existing = await this.prisma.tryOnSourceImage.findUnique({
        where: {
          userId_contentHash: {
            userId,
            contentHash,
          },
        },
      });

      if (existing) {
        const rescreen = this.photoScreeningService.isCurrent(
          existing.checkVersion,
        )
          ? null
          : await this.photoScreeningService.screen({
              buffer: normalized.data,
              mimeType: 'image/webp',
            });

        const updated = await this.prisma.tryOnSourceImage.update({
          where: { id: existing.id },
          data: {
            lastUsedAt: new Date(),
            consentVersion: input.consentVersion,
            ...(rescreen
              ? {
                  checkVersion: rescreen.version,
                  checkedAt: new Date(),
                  checkWarnings: rescreen.warnings,
                }
              : {}),
          },
        });

        return {
          sourceImage: this.toTryOnSourceImageSummary(updated),
          deduplicated: true,
        };
      }

      // Screen before anything is stored: a rejected photo leaves no trace.
      const screening = await this.photoScreeningService.screen({
        buffer: normalized.data,
        mimeType: 'image/webp',
      });

      const sourceImageId = randomUUID();
      const objectKey = this.r2Service.buildSourceImageObjectKey(
        userId,
        sourceImageId,
      );
      const thumbnailObjectKey =
        this.r2Service.buildSourceImageThumbnailObjectKey(
          userId,
          sourceImageId,
        );

      await Promise.all([
        this.r2Service.putObject(
          objectKey,
          normalized.data,
          NORMALIZED_SOURCE_MIME_TYPE,
        ),
        this.r2Service.putObject(
          thumbnailObjectKey,
          thumbnail.data,
          'image/webp',
        ),
      ]);

      const sourceImage = await this.prisma.$transaction(async (tx) => {
        const existingCount = await tx.tryOnSourceImage.count({
          where: { userId },
        });

        return tx.tryOnSourceImage.create({
          data: {
            id: sourceImageId,
            userId,
            objectKey,
            thumbnailObjectKey,
            contentHash,
            mimeType: 'image/webp',
            width: normalized.info.width ?? 0,
            height: normalized.info.height ?? 0,
            sizeBytes: normalized.info.size ?? normalized.data.byteLength,
            consentVersion: input.consentVersion,
            isDefault: existingCount === 0,
            lastUsedAt: new Date(),
            checkVersion: screening.version,
            checkedAt: new Date(),
            checkWarnings: screening.warnings,
          },
        });
      });

      return {
        sourceImage: this.toTryOnSourceImageSummary(sourceImage),
        deduplicated: false,
      };
    } catch (error) {
      throw this.toHttpError(error);
    } finally {
      await this.safeDeleteObject(input.objectKey);
    }
  }

  async listSourceImages(userId: string): Promise<TryOnSourceImagesResponse> {
    const items = await this.prisma.tryOnSourceImage.findMany({
      where: { userId },
      orderBy: [
        { isDefault: 'desc' },
        { lastUsedAt: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return {
      items: items.map((item) => this.toTryOnSourceImageSummary(item)),
    };
  }

  async setDefaultSourceImage(
    userId: string,
    sourceImageId: string,
  ): Promise<SetTryOnSourceImageDefaultResponse> {
    const sourceImage = await this.prisma.tryOnSourceImage.findFirst({
      where: {
        id: sourceImageId,
        userId,
      },
    });

    if (!sourceImage) {
      throw new NotFoundException('Saved photo not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.tryOnSourceImage.updateMany({
        where: { userId },
        data: { isDefault: false },
      });

      return tx.tryOnSourceImage.update({
        where: { id: sourceImageId },
        data: {
          isDefault: true,
          lastUsedAt: new Date(),
        },
      });
    });

    return {
      sourceImage: this.toTryOnSourceImageSummary(updated),
    };
  }

  async deleteSourceImage(
    userId: string,
    sourceImageId: string,
  ): Promise<DeleteTryOnSourceImageResponse> {
    const sourceImage = await this.prisma.tryOnSourceImage.findFirst({
      where: {
        id: sourceImageId,
        userId,
      },
    });

    if (!sourceImage) {
      throw new NotFoundException('Saved photo not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.tryOnSourceImage.delete({
        where: { id: sourceImageId },
      });

      if (!sourceImage.isDefault) {
        return;
      }

      const replacement = await tx.tryOnSourceImage.findFirst({
        where: { userId },
        orderBy: [{ lastUsedAt: 'desc' }, { createdAt: 'desc' }],
      });

      if (replacement) {
        await tx.tryOnSourceImage.update({
          where: { id: replacement.id },
          data: { isDefault: true },
        });
      }
    });

    await Promise.all([
      this.safeDeleteObject(sourceImage.objectKey),
      this.safeDeleteObject(sourceImage.thumbnailObjectKey),
    ]);

    return { deleted: true };
  }

  async listResults(userId: string): Promise<TryOnResultsResponse> {
    const results = await this.prisma.tryOnResult.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
        sourceImage: {
          select: {
            id: true,
            thumbnailObjectKey: true,
          },
        },
      },
    });

    return {
      items: results.map((result) => this.toTryOnResultSummary(result)),
    };
  }

  async deleteResult(
    userId: string,
    resultId: string,
  ): Promise<DeleteTryOnResultResponse> {
    const result = await this.prisma.tryOnResult.findFirst({
      where: {
        id: resultId,
        userId,
      },
    });

    if (!result) {
      throw new NotFoundException('Try-on result not found');
    }

    await this.prisma.tryOnResult.delete({
      where: { id: resultId },
    });

    await this.safeDeleteObject(result.resultObjectKey);

    return { deleted: true };
  }

  async initiate(
    userId: string,
    input: {
      productId: string;
      sourceImageId: string;
      consentVersion: string;
    },
  ): Promise<InitiateTryOnResponse> {
    const [sourceImage, productAsset, user] = await Promise.all([
      this.prisma.tryOnSourceImage.findFirst({
        where: {
          id: input.sourceImageId,
          userId,
        },
      }),
      this.productAssetsService.getApprovedAssetForProduct(input.productId),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { tryOnCreditsRemaining: true },
      }),
    ]);

    if (!sourceImage) {
      throw new NotFoundException('Saved photo not found');
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.assertCurrentConsent(input.consentVersion);
    // Photos saved before screening existed, or under an older screening
    // version, are screened now: before any cached result is served or a
    // credit is spent.
    if (!this.photoScreeningService.isCurrent(sourceImage.checkVersion)) {
      await this.rescreenSourceImage(sourceImage);
    }

    const cacheKey = this.buildCacheKey({
      sourceImageContentHash: sourceImage.contentHash,
      productId: input.productId,
      assetVersion: productAsset.updatedAt.toISOString(),
      providerName: this.generationService.name,
      providerModel: this.generationService.model,
    });

    const cachedResult = await this.prisma.tryOnResult.findUnique({
      where: {
        userId_cacheKey: {
          userId,
          cacheKey,
        },
      },
      include: {
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
        sourceImage: {
          select: {
            id: true,
            thumbnailObjectKey: true,
          },
        },
      },
    });

    // Under `enforce`, a result that failed the quality check while in shadow
    // mode is not served again; the new job replaces it on completion.
    if (
      cachedResult &&
      this.resultQualityService.isServable(cachedResult.qualityVerdict)
    ) {
      await this.prisma.tryOnSourceImage.update({
        where: { id: sourceImage.id },
        data: {
          lastUsedAt: new Date(),
        },
      });

      return {
        jobId: null,
        status: 'done',
        creditsRemaining: user.tryOnCreditsRemaining,
        cachedResult: this.toTryOnResultSummary(cachedResult),
      };
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const activeJob = await tx.tryOnJob.findFirst({
          where: {
            userId,
            status: { in: ['pending', 'processing'] },
          },
          select: { id: true },
        });

        if (activeJob) {
          throw new ConflictException(
            'Finish the current try-on before starting another one.',
          );
        }

        if (user.tryOnCreditsRemaining <= 0) {
          throw new ConflictException('You are out of try-on credits.');
        }

        await tx.user.update({
          where: { id: userId },
          data: {
            tryOnCreditsRemaining: {
              decrement: 1,
            },
          },
        });

        await tx.tryOnSourceImage.update({
          where: { id: sourceImage.id },
          data: {
            lastUsedAt: new Date(),
          },
        });

        const job = await tx.tryOnJob.create({
          data: {
            userId,
            productId: input.productId,
            sourceImageId: sourceImage.id,
            providerName: this.generationService.name,
            consentVersion: input.consentVersion,
            status: 'pending',
          },
        });

        return {
          jobId: job.id,
          creditsRemaining: user.tryOnCreditsRemaining - 1,
        };
      });

      // The job is now in the queue (the job table); a worker claims it.
      return {
        jobId: created.jobId,
        status: 'pending',
        creditsRemaining: created.creditsRemaining,
        cachedResult: null,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Finish the current try-on before starting another one.',
        );
      }

      throw error;
    }
  }

  async getJob(userId: string, jobId: string): Promise<TryOnJobResponse> {
    await this.expireOverdueJob(userId, jobId);

    const job = await this.prisma.tryOnJob.findFirst({
      where: {
        id: jobId,
        userId,
      },
      include: {
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
        user: {
          select: {
            tryOnCreditsRemaining: true,
          },
        },
      },
    });

    if (!job) {
      throw new NotFoundException('Try-on job not found');
    }

    // The column is free text in the database; only trust known codes.
    const parsedFailureCode = TryOnFailureCodeSchema.safeParse(job.failureCode);
    const failureCode = parsedFailureCode.success
      ? parsedFailureCode.data
      : null;

    return {
      job: {
        id: job.id,
        productId: job.productId,
        productSlug: job.product.slug,
        productName: job.product.name,
        sourceImageId: job.sourceImageId,
        status: job.status,
        failureCode,
        failureReason: failureCode
          ? TRY_ON_FAILURE_MESSAGES[failureCode]
          : null,
        signedResultUrl: job.resultObjectKey
          ? this.r2Service.createSignedReadUrl(job.resultObjectKey)
          : null,
        providerName: job.providerName,
        providerLatencyMs: job.providerLatencyMs,
        createdAt: job.createdAt.toISOString(),
        startedAt: job.startedAt?.toISOString() ?? null,
        completedAt: job.completedAt?.toISOString() ?? null,
        creditsRemaining: job.user.tryOnCreditsRemaining,
      },
    };
  }

  async saveResult(userId: string, jobId: string): Promise<SaveTryOnResponse> {
    const job = await this.prisma.tryOnJob.findFirst({
      where: {
        id: jobId,
        userId,
        status: 'done',
      },
      include: {
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
    });

    if (!job?.resultObjectKey) {
      throw new NotFoundException('Try-on result not found');
    }

    const savedTryOn = await this.prisma.savedTryOn.create({
      data: {
        userId,
        productId: job.productId,
        resultObjectKey: job.resultObjectKey,
      },
    });

    return {
      savedTryOn: {
        id: savedTryOn.id,
        productId: job.productId,
        productSlug: job.product.slug,
        productName: job.product.name,
        signedResultUrl: this.r2Service.createSignedReadUrl(
          job.resultObjectKey,
        ),
        createdAt: savedTryOn.createdAt.toISOString(),
      },
    };
  }

  async listSaved(userId: string): Promise<SavedTryOnsResponse> {
    const saved = await this.prisma.savedTryOn.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
    });

    return {
      items: saved.map((item) => ({
        id: item.id,
        productId: item.productId,
        productSlug: item.product.slug,
        productName: item.product.name,
        signedResultUrl: this.r2Service.createSignedReadUrl(
          item.resultObjectKey,
        ),
        createdAt: item.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Runs one try-on job. Safe to call more than once for the same job: only the
   * call that moves the job from `pending` to `processing` does any work, and a
   * result is only recorded while the job is still `processing`.
   */
  /**
   * Runs one attempt of a job the queue has claimed. Records its own outcome:
   * done, retried later, or failed and refunded. Only throws if the database
   * is unreachable, in which case the lease recovery retries the job.
   */
  async runClaimedJob(claimed: ClaimedTryOnJob): Promise<void> {
    const jobId = claimed.id;
    const job = await this.prisma.tryOnJob.findUnique({
      where: { id: jobId },
      include: {
        product: {
          select: {
            slug: true,
            name: true,
          },
        },
        sourceImage: true,
      },
    });

    if (
      !job ||
      job.status !== 'processing' ||
      job.attemptCount !== claimed.attempt
    ) {
      // Another attempt owns the job now, or it already finished.
      return;
    }

    let uploadedResultKey: string | null = null;
    // A legacy raw upload must survive until the job can no longer retry.
    let finished = true;

    try {
      const [productAsset, sourceObject] = await Promise.all([
        this.productAssetsService.getApprovedAssetForProduct(job.productId),
        job.sourceImageId && job.sourceImage
          ? this.r2Service.getObject(job.sourceImage.objectKey)
          : job.sourceObjectKey
            ? this.r2Service.getObject(job.sourceObjectKey)
            : Promise.reject(
                new TryOnSystemError(
                  'internal_error',
                  false,
                  'job has neither a saved photo nor a raw upload',
                ),
              ),
      ]);

      const sourceMimeType =
        job.sourceImage?.mimeType ??
        (await this.serverValidatorService.validate(sourceObject.buffer))
          .mimeType;

      const productImage = await this.fetchProductImage(
        productAsset.overlayUrl,
      );

      const { generation, resultMimeType, quality } =
        await this.generateCheckedResult(job.id, {
          productName: job.product.name,
          sourceImage: {
            buffer: sourceObject.buffer,
            mimeType: sourceMimeType,
          },
          productImage,
        });

      const resultId = randomUUID();
      const resultObjectKey = this.r2Service.buildResultObjectKey(
        job.userId,
        resultId,
        resultMimeType,
      );

      await this.r2Service.putObject(
        resultObjectKey,
        generation.resultBuffer,
        resultMimeType,
      );
      uploadedResultKey = resultObjectKey;

      const assetVersion = productAsset.updatedAt.toISOString();
      const cacheKey =
        job.sourceImage && job.sourceImageId
          ? this.buildCacheKey({
              sourceImageContentHash: job.sourceImage.contentHash,
              productId: job.productId,
              assetVersion,
              providerName: this.generationService.name,
              providerModel: this.generationService.model,
            })
          : `legacy:${job.id}`;

      await this.prisma.$transaction(async (tx) => {
        const completed = await tx.tryOnJob.updateMany({
          where: {
            id: job.id,
            status: 'processing',
            attemptCount: claimed.attempt,
          },
          data: {
            status: 'done',
            resultObjectKey,
            providerJobId: generation.providerJobId,
            providerLatencyMs: generation.latencyMs,
            completedAt: new Date(),
          },
        });

        if (completed.count === 0) {
          throw new TryOnJobNoLongerActiveError(job.id);
        }

        // A cached result for the same key exists only if it was not servable
        // (failed the quality check) or another job finished first. Keep it in
        // history but stop serving it from the cache.
        const superseded = await tx.tryOnResult.findUnique({
          where: { userId_cacheKey: { userId: job.userId, cacheKey } },
          select: { id: true },
        });
        if (superseded) {
          await tx.tryOnResult.update({
            where: { id: superseded.id },
            data: { cacheKey: `replaced:${superseded.id}` },
          });
        }

        await tx.tryOnResult.create({
          data: {
            id: resultId,
            userId: job.userId,
            productId: job.productId,
            sourceImageId: job.sourceImageId,
            resultObjectKey,
            cacheKey,
            providerName: this.generationService.name,
            promptVersion: TRY_ON_PROMPT_VERSION,
            assetVersion,
            qualityVerdict: quality.verdict,
            qualityRating: quality.rating,
            qualityIssues: quality.issues,
            qualityCheckVersion: quality.version,
          },
        });

        if (job.sourceImageId) {
          await tx.tryOnSourceImage.update({
            where: { id: job.sourceImageId },
            data: {
              lastUsedAt: new Date(),
            },
          });
        }
      });
    } catch (error) {
      if (uploadedResultKey) {
        await this.safeDeleteObject(uploadedResultKey);
      }

      if (error instanceof TryOnJobNoLongerActiveError) {
        // Another attempt or the deadline sweep owns the job; it cleans up.
        finished = false;
        this.logger.warn(
          `Discarded late result for job ${job.id} attempt ${claimed.attempt}: the attempt no longer owns the job`,
        );
      } else {
        finished = await this.recordAttemptFailure(claimed, error);
      }
    } finally {
      if (finished && job.sourceObjectKey) {
        await this.safeDeleteObject(job.sourceObjectKey);
      }
    }
  }

  /**
   * Generates a result and checks it. Under `enforce`, a result that fails the
   * quality check is regenerated once (same job, same credit); a second
   * failure fails the job with `quality_check_failed`, which refunds it.
   */
  private async generateCheckedResult(
    jobId: string,
    input: {
      productName: string;
      sourceImage: GenerationImageInput;
      productImage: GenerationImageInput;
    },
  ): Promise<{
    generation: TryOnGenerationResult;
    resultMimeType: string;
    quality: ResultQualityAssessment;
  }> {
    const mode = this.resultQualityService.mode;
    const maxAttempts = mode === 'enforce' ? 2 : 1;

    for (let attempt = 1; ; attempt += 1) {
      const generation = await this.generationService.generate({
        jobId,
        prompt: buildTryOnPrompt(input.productName),
        sourceImage: input.sourceImage,
        productImage: input.productImage,
      });
      const resultMimeType = await detectResultMimeType(
        generation.resultBuffer,
        generation.resultMimeType,
      );
      const quality = await this.resultQualityService.assess(mode, jobId, {
        source: input.sourceImage,
        product: input.productImage,
        result: { buffer: generation.resultBuffer, mimeType: resultMimeType },
      });

      if (mode !== 'enforce' || quality.verdict !== 'fail') {
        return { generation, resultMimeType, quality };
      }

      if (attempt >= maxAttempts) {
        throw new TryOnSystemError(
          'quality_check_failed',
          false,
          `failed after ${attempt} attempts: ${quality.issues.join(', ')}`,
        );
      }
    }
  }

  /**
   * Decides what a failed attempt means for the job. A rejection or a
   * permanent failure ends the job and refunds it; a temporary failure is
   * retried after a backoff while attempts remain. Returns whether the job is
   * finished.
   */
  private async recordAttemptFailure(
    claimed: ClaimedTryOnJob,
    error: unknown,
  ): Promise<boolean> {
    if (error instanceof TryOnRejectionError) {
      await this.jobQueue.fail(
        claimed.id,
        'rejected',
        error.code,
        claimed.attempt,
      );
      return true;
    }

    const systemError = toTryOnSystemError(error);
    const detail =
      `${systemError.code}` +
      (systemError.detail ? ` (${systemError.detail})` : '');

    if (
      systemError.retryable &&
      claimed.attempt < TRY_ON_JOB_MAX_ATTEMPTS &&
      (await this.jobQueue.retryLater(claimed))
    ) {
      this.logger.warn(
        `Try-on job ${claimed.id} attempt ${claimed.attempt}/${TRY_ON_JOB_MAX_ATTEMPTS} failed, retrying: ${detail}`,
      );
      return false;
    }

    this.logger.error(
      `Try-on job ${claimed.id} failed on attempt ${claimed.attempt}: ${detail}`,
      error instanceof Error ? error.stack : undefined,
    );
    await this.jobQueue.fail(
      claimed.id,
      'failed',
      systemError.code,
      claimed.attempt,
    );
    return true;
  }

  private async fetchProductImage(
    url: string,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    let response: Response;
    try {
      response = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.timeout(PRODUCT_ASSET_FETCH_TIMEOUT_MS),
      });
    } catch (error) {
      throw new TryOnSystemError(
        'asset_unavailable',
        true,
        `product asset fetch failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }

    if (!response.ok) {
      throw new TryOnSystemError(
        'asset_unavailable',
        response.status >= 500,
        `product asset returned HTTP ${response.status}`,
      );
    }

    let buffer: Buffer;
    try {
      buffer = Buffer.from(await response.arrayBuffer());
    } catch (error) {
      throw new TryOnSystemError(
        'asset_unavailable',
        true,
        `product asset body unreadable: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }

    return {
      buffer,
      mimeType:
        response.headers.get('content-type')?.split(';')[0]?.trim() ||
        'image/png',
    };
  }

  /**
   * Frees jobs whose worker died and ends jobs that took too long. The worker
   * calls this periodically; it is safe to run from several processes.
   */
  async recoverStuckJobs(): Promise<void> {
    const now = new Date();

    for (const job of await this.jobQueue.findExpiredLeases(now)) {
      const claimed = { id: job.id, attempt: job.attemptCount };
      if (claimed.attempt < TRY_ON_JOB_MAX_ATTEMPTS) {
        if (await this.jobQueue.release(claimed)) {
          this.logger.warn(
            `Try-on job ${job.id} attempt ${claimed.attempt} exceeded its lease; requeued`,
          );
        }
      } else {
        await this.finishTimedOut(job.id, claimed.attempt);
      }
    }

    for (const job of await this.jobQueue.findOverdue(now)) {
      await this.finishTimedOut(job.id);
    }
  }

  /**
   * Ends the user's job if it is past the deadline, so a user is never left
   * waiting when no worker is running.
   */
  private async expireOverdueJob(userId: string, jobId: string): Promise<void> {
    const [overdue] = await this.jobQueue.findOverdue(new Date(), {
      userId,
      jobId,
    });
    if (overdue) {
      await this.finishTimedOut(overdue.id);
    }
  }

  private async finishTimedOut(jobId: string, attempt?: number): Promise<void> {
    const failed = await this.jobQueue.fail(
      jobId,
      'failed',
      'timed_out',
      attempt,
    );
    if (failed) {
      this.logger.warn(`Try-on job ${jobId} timed out and was refunded`);
      if (failed.sourceObjectKey) {
        await this.safeDeleteObject(failed.sourceObjectKey);
      }
    }
  }

  private assertCurrentConsent(consentVersion: string): void {
    if (consentVersion !== TRY_ON_CONSENT_VERSION) {
      throw new ConflictException({
        statusCode: 409,
        message:
          'Our try-on consent has been updated. Please review and accept it to continue.',
        code: 'consent_outdated' satisfies TryOnErrorCode,
      });
    }
  }

  private async rescreenSourceImage(sourceImage: {
    id: string;
    objectKey: string;
    mimeType: string;
  }): Promise<void> {
    try {
      const object = await this.r2Service.getObject(sourceImage.objectKey);
      const screening = await this.photoScreeningService.screen({
        buffer: object.buffer,
        mimeType: sourceImage.mimeType,
      });
      await this.prisma.tryOnSourceImage.update({
        where: { id: sourceImage.id },
        data: {
          checkVersion: screening.version,
          checkedAt: new Date(),
          checkWarnings: screening.warnings,
        },
      });
    } catch (error) {
      throw this.toHttpError(error);
    }
  }

  /**
   * Maps photo rejections and checker outages to HTTP errors that carry a
   * stable `code`. Other errors pass through unchanged.
   */
  private toHttpError(error: unknown): unknown {
    if (error instanceof TryOnRejectionError) {
      return new UnprocessableEntityException({
        statusCode: 422,
        message: error.message,
        code: error.code,
      });
    }

    if (
      error instanceof TryOnSystemError &&
      error.code === 'check_unavailable'
    ) {
      return new ServiceUnavailableException({
        statusCode: 503,
        message: error.message,
        code: error.code,
      });
    }

    return error;
  }

  private toTryOnSourceImageSummary(input: {
    id: string;
    objectKey: string;
    thumbnailObjectKey: string;
    width: number;
    height: number;
    sizeBytes: number;
    isDefault: boolean;
    checkWarnings: string[];
    lastUsedAt: Date;
    createdAt: Date;
  }): TryOnSourceImageSummary {
    return {
      id: input.id,
      signedImageUrl: this.r2Service.createSignedReadUrl(input.objectKey),
      signedThumbnailUrl: this.r2Service.createSignedReadUrl(
        input.thumbnailObjectKey,
      ),
      width: input.width,
      height: input.height,
      sizeBytes: input.sizeBytes,
      isDefault: input.isDefault,
      warnings: input.checkWarnings.filter(
        (warning): warning is TryOnPhotoWarning =>
          TryOnPhotoWarningSchema.safeParse(warning).success,
      ),
      lastUsedAt: input.lastUsedAt.toISOString(),
      createdAt: input.createdAt.toISOString(),
    };
  }

  private toTryOnResultSummary(input: {
    id: string;
    productId: string;
    resultObjectKey: string;
    createdAt: Date;
    product: {
      slug: string;
      name: string;
    };
    sourceImage: {
      id: string;
      thumbnailObjectKey: string;
    } | null;
  }): TryOnResultSummary {
    return {
      id: input.id,
      productId: input.productId,
      productSlug: input.product.slug,
      productName: input.product.name,
      sourceImageId: input.sourceImage?.id ?? null,
      sourceImageThumbnailUrl: input.sourceImage
        ? this.r2Service.createSignedReadUrl(
            input.sourceImage.thumbnailObjectKey,
          )
        : null,
      signedResultUrl: this.r2Service.createSignedReadUrl(
        input.resultObjectKey,
      ),
      createdAt: input.createdAt.toISOString(),
    };
  }

  private buildCacheKey(input: {
    sourceImageContentHash: string;
    productId: string;
    assetVersion: string;
    providerName: string;
    providerModel: string;
  }): string {
    return hashBuffer(
      Buffer.from(
        [
          input.sourceImageContentHash,
          input.productId,
          input.assetVersion,
          input.providerName,
          input.providerModel,
          TRY_ON_PROMPT_VERSION,
        ].join(':'),
      ),
    );
  }

  private async safeDeleteObject(objectKey: string): Promise<void> {
    try {
      await this.r2Service.deleteObject(objectKey);
    } catch (error) {
      console.warn('[try-on] failed to delete object', objectKey, error);
    }
  }
}
