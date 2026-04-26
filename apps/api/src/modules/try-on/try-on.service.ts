import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TryOnStatus } from '@prisma/client';
import type {
  CreateTryOnUploadUrlResponse,
  InitiateTryOnResponse,
  SaveTryOnResponse,
  SavedTryOnsResponse,
  TryOnJobResponse,
} from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';
import { GenerationService } from '../../integrations/generation/generation.service';
import { R2Service } from '../../integrations/storage/r2.service';
import { ProductAssetsService } from '../product-assets/product-assets.service';
import { ServerValidatorService } from './server-validator';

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

  async initiate(
    userId: string,
    input: {
      productId: string;
      sourceObjectKey: string;
      consentVersion: string;
    },
  ): Promise<InitiateTryOnResponse> {
    if (
      !this.r2Service.isAllowedRawObjectKeyForUser(
        input.sourceObjectKey,
        userId,
      )
    ) {
      throw new ConflictException(
        'That upload key is not valid for this account',
      );
    }

    await this.productAssetsService.getApprovedAssetForProduct(input.productId);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const [user, activeJob] = await Promise.all([
          tx.user.findUnique({
            where: { id: userId },
            select: { tryOnCreditsRemaining: true },
          }),
          tx.tryOnJob.findFirst({
            where: {
              userId,
              status: { in: ['pending', 'processing'] },
            },
            select: { id: true },
          }),
        ]);

        if (!user) {
          throw new NotFoundException('User not found');
        }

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

        const job = await tx.tryOnJob.create({
          data: {
            userId,
            productId: input.productId,
            sourceObjectKey: input.sourceObjectKey,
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
      },
    });

    if (!job || job.status !== 'pending') {
      return;
    }

    try {
      const [sourceObject, productAsset] = await Promise.all([
        this.r2Service.getObject(job.sourceObjectKey),
        this.productAssetsService.getApprovedAssetForProduct(job.productId),
      ]);

      const sourceValidation = await this.serverValidatorService.validate(
        sourceObject.buffer,
      );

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
          mimeType: sourceValidation.mimeType,
        },
        productImage: {
          buffer: productImageBuffer,
          mimeType: productImageMimeType,
        },
      });

      const resultObjectKey = this.r2Service.buildResultObjectKey(
        job.userId,
        job.id,
      );
      await this.r2Service.putObject(
        resultObjectKey,
        generation.resultBuffer,
        'image/png',
      );

      await this.prisma.tryOnJob.update({
        where: { id: job.id },
        data: {
          status: 'done',
          resultObjectKey,
          providerJobId: generation.providerJobId,
          providerLatencyMs: generation.latencyMs,
          completedAt: new Date(),
        },
      });

      await this.r2Service.deleteObject(job.sourceObjectKey);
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
      await this.safeDeleteObject(job.sourceObjectKey);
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
    await this.safeDeleteObject(staleJob.sourceObjectKey);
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
