import { Injectable, NotFoundException } from '@nestjs/common';
import type { AssetQaStatus, ProductAssetSummary } from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ProductAssetsService {
  constructor(private readonly prisma: PrismaService) {}

  async getApprovedAssetForProduct(productId: string): Promise<{
    id: string;
    productId: string;
    productSlug: string;
    productName: string;
    qaStatus: AssetQaStatus;
    overlayUrl: string;
    notes: string | null;
    updatedAt: Date;
  }> {
    const asset = await this.prisma.productAsset.findFirst({
      where: {
        productId,
        qaStatus: 'approved',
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

    if (!asset) {
      throw new NotFoundException('Try-on is not ready for this product yet');
    }

    return {
      id: asset.id,
      productId: asset.productId,
      productSlug: asset.product.slug,
      productName: asset.product.name,
      qaStatus: asset.qaStatus,
      overlayUrl: asset.overlayUrl,
      notes: asset.notes,
      updatedAt: asset.updatedAt,
    };
  }

  toSummary(input: {
    id: string;
    productId: string;
    productSlug: string;
    productName: string;
    qaStatus: AssetQaStatus;
    overlayUrl: string;
    notes: string | null;
    updatedAt: Date;
  }): ProductAssetSummary {
    return {
      id: input.id,
      productId: input.productId,
      productSlug: input.productSlug,
      productName: input.productName,
      qaStatus: input.qaStatus,
      overlayUrl: input.overlayUrl,
      notes: input.notes,
      updatedAt: input.updatedAt.toISOString(),
    };
  }
}
