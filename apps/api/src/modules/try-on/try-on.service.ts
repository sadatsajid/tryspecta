import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TryOnStatus } from '@prisma/client';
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
} from '@repo/types';
import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PrismaService } from '../../prisma/prisma.service';
import { GenerationService } from '../../integrations/generation/generation.service';
import { R2Service } from '../../integrations/storage/r2.service';
import { ProductAssetsService } from '../product-assets/product-assets.service';
import { ServerValidatorService } from './server-validator';

const TRY_ON_PROMPT_VERSION = 'v2-source-image-memory';
const SOURCE_IMAGE_MAX_DIMENSION = 1600;
const SOURCE_IMAGE_QUALITY = 88;
const SOURCE_IMAGE_THUMBNAIL_SIZE = 320;

function hashBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

@Injectable()
export class TryOnService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productAssetsService: ProductAssetsService,
    private readonly generationService: GenerationService,
    private readonly r2Service: R2Service,
    private readonly serverValidatorService: ServerValidatorService,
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
      const rawObject = await this.r2Service.getObject(input.objectKey);
      await this.serverValidatorService.validate(rawObject.buffer);

      const normalized = await sharp(rawObject.buffer)
        .rotate()
        .resize({
          width: SOURCE_IMAGE_MAX_DIMENSION,
          height: SOURCE_IMAGE_MAX_DIMENSION,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: SOURCE_IMAGE_QUALITY })
        .toBuffer({ resolveWithObject: true });

      const thumbnail = await sharp(normalized.data)
        .resize({
          width: SOURCE_IMAGE_THUMBNAIL_SIZE,
          height: SOURCE_IMAGE_THUMBNAIL_SIZE,
          fit: 'cover',
          position: 'attention',
        })
        .webp({ quality: SOURCE_IMAGE_QUALITY })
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
        const updated = await this.prisma.tryOnSourceImage.update({
          where: { id: existing.id },
          data: {
            lastUsedAt: new Date(),
          },
        });

        return {
          sourceImage: this.toTryOnSourceImageSummary(updated),
          deduplicated: true,
        };
      }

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
        this.r2Service.putObject(objectKey, normalized.data, 'image/webp'),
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
          },
        });
      });

      return {
        sourceImage: this.toTryOnSourceImageSummary(sourceImage),
        deduplicated: false,
      };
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

    const cacheKey = this.buildCacheKey({
      sourceImageContentHash: sourceImage.contentHash,
      productId: input.productId,
      assetVersion: productAsset.updatedAt.toISOString(),
      providerName: this.generationService.name,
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

    if (cachedResult) {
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

      void this.processJob(created.jobId);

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
    await this.sweepStaleJob(userId, jobId);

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

    return {
      job: {
        id: job.id,
        productId: job.productId,
        productSlug: job.product.slug,
        productName: job.product.name,
        sourceImageId: job.sourceImageId,
        status: job.status,
        failureReason: job.failureReason,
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

  private async processJob(jobId: string): Promise<void> {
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

    if (!job || job.status !== 'pending') {
      return;
    }

    try {
      const [productAsset, sourceObject] = await Promise.all([
        this.productAssetsService.getApprovedAssetForProduct(job.productId),
        job.sourceImageId && job.sourceImage
          ? this.r2Service.getObject(job.sourceImage.objectKey)
          : job.sourceObjectKey
            ? this.r2Service.getObject(job.sourceObjectKey)
            : Promise.reject(
                new Error('A saved photo is required to generate this try-on.'),
              ),
      ]);

      const sourceMimeType =
        job.sourceImage?.mimeType ??
        (await this.serverValidatorService.validate(sourceObject.buffer))
          .mimeType;

      const productAssetResponse = await fetch(productAsset.overlayUrl, {
        cache: 'no-store',
      });
      if (!productAssetResponse.ok) {
        throw new Error(
          'Product asset could not be loaded for try-on generation.',
        );
      }

      const productImageBuffer = Buffer.from(
        await productAssetResponse.arrayBuffer(),
      );
      const productImageMimeType =
        productAssetResponse.headers
          .get('content-type')
          ?.split(';')[0]
          ?.trim() || 'image/png';

      await this.prisma.tryOnJob.update({
        where: { id: job.id },
        data: {
          status: 'processing',
          startedAt: new Date(),
        },
      });

      const generation = await this.generationService.generate({
        jobId: job.id,
        prompt: this.buildPrompt(job.product.name),
        sourceImage: {
          buffer: sourceObject.buffer,
          mimeType: sourceMimeType,
        },
        productImage: {
          buffer: productImageBuffer,
          mimeType: productImageMimeType,
        },
      });

      const resultId = randomUUID();
      const resultObjectKey = this.r2Service.buildResultObjectKey(
        job.userId,
        resultId,
      );

      await this.r2Service.putObject(
        resultObjectKey,
        generation.resultBuffer,
        'image/png',
      );

      const cacheKey =
        job.sourceImage && job.sourceImageId
          ? this.buildCacheKey({
              sourceImageContentHash: job.sourceImage.contentHash,
              productId: job.productId,
              assetVersion: productAsset.updatedAt.toISOString(),
              providerName: this.generationService.name,
            })
          : `legacy:${job.id}`;

      await this.prisma.$transaction(async (tx) => {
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
            assetVersion: productAsset.updatedAt.toISOString(),
          },
        });

        await tx.tryOnJob.update({
          where: { id: job.id },
          data: {
            status: 'done',
            resultObjectKey,
            providerJobId: generation.providerJobId,
            providerLatencyMs: generation.latencyMs,
            completedAt: new Date(),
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

      if (job.sourceObjectKey) {
        await this.safeDeleteObject(job.sourceObjectKey);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'We could not complete that try-on.';

      const nextStatus: TryOnStatus =
        /upload|photo|image|front-facing|clearer|JPG|PNG|WebP/i.test(message)
          ? 'rejected'
          : 'failed';

      await this.markJobFailed(job.id, nextStatus, message);
      if (job.sourceObjectKey) {
        await this.safeDeleteObject(job.sourceObjectKey);
      }
    }
  }

  private async sweepStaleJob(userId: string, jobId: string): Promise<void> {
    const cutoff = new Date(Date.now() - 5 * 60 * 1000);
    const staleJob = await this.prisma.tryOnJob.findFirst({
      where: {
        id: jobId,
        userId,
        status: { in: ['pending', 'processing'] },
        OR: [
          {
            startedAt: {
              lt: cutoff,
            },
          },
          {
            startedAt: null,
            createdAt: {
              lt: cutoff,
            },
          },
        ],
      },
    });

    if (!staleJob) {
      return;
    }

    await this.markJobFailed(
      staleJob.id,
      'failed',
      'This try-on took too long and your credit was refunded.',
    );
    if (staleJob.sourceObjectKey) {
      await this.safeDeleteObject(staleJob.sourceObjectKey);
    }
  }

  private async markJobFailed(
    jobId: string,
    status: 'failed' | 'rejected',
    failureReason: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const job = await tx.tryOnJob.findUnique({
        where: { id: jobId },
        select: {
          id: true,
          userId: true,
          status: true,
        },
      });

      if (!job || !['pending', 'processing'].includes(job.status)) {
        return;
      }

      await tx.tryOnJob.update({
        where: { id: jobId },
        data: {
          status,
          failureReason,
          completedAt: new Date(),
        },
      });

      await tx.user.update({
        where: { id: job.userId },
        data: {
          tryOnCreditsRemaining: {
            increment: 1,
          },
        },
      });
    });
  }

  private toTryOnSourceImageSummary(input: {
    id: string;
    objectKey: string;
    thumbnailObjectKey: string;
    width: number;
    height: number;
    sizeBytes: number;
    isDefault: boolean;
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
  }): string {
    return hashBuffer(
      Buffer.from(
        [
          input.sourceImageContentHash,
          input.productId,
          input.assetVersion,
          input.providerName,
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

  private buildPrompt(productName: string): string {
    return [
      'Edit the first image so the person is wearing the eyewear shown in the second image.',
      'Preserve the person identity, facial features, hair, skin tone, expression, pose, and background naturally.',
      'Match the frame shape and color faithfully.',
      'Do not change the person into someone else.',
      `The eyewear product name is "${productName}".`,
    ].join(' ');
  }
}
