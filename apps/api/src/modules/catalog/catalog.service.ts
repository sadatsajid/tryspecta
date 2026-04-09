import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductCategory } from '@prisma/client';
import type {
  ProductDetail,
  ProductListItem,
  ProductDetailResponse,
  ProductsListResponse,
} from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';

interface ListProductsParams {
  category?: ProductCategory;
  limit: number;
  offset: number;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(
    params: ListProductsParams,
  ): Promise<ProductsListResponse> {
    const where = {
      isActive: true,
      ...(params.category ? { category: params.category } : {}),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: params.offset,
        take: params.limit,
        include: {
          images: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: products.map((product) => this.mapProductListItem(product)),
      total,
      limit: params.limit,
      offset: params.offset,
    };
  }

  async getProductBySlug(slug: string): Promise<ProductDetailResponse> {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        properties: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with slug "${slug}" was not found`);
    }

    return {
      product: this.mapProductDetail(product),
    };
  }

  private mapProductListItem(product: {
    id: string;
    slug: string;
    name: string;
    category: ProductCategory;
    description: string;
    priceCents: number;
    currency: string;
    images: Array<{ url: string; alt: string }>;
  }): ProductListItem {
    const primaryImage = product.images[0];

    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      description: product.description,
      priceCents: product.priceCents,
      currency: product.currency,
      primaryImageUrl:
        primaryImage?.url ??
        'https://example.com/placeholder-product-image.jpg',
      primaryImageAlt: primaryImage?.alt ?? product.name,
    };
  }

  private mapProductDetail(product: {
    id: string;
    slug: string;
    name: string;
    category: ProductCategory;
    description: string;
    priceCents: number;
    currency: string;
    images: Array<{ url: string; alt: string; sortOrder: number }>;
    properties: Array<{ key: string; value: string }>;
  }): ProductDetail {
    const listItem = this.mapProductListItem(product);

    return {
      ...listItem,
      images: product.images.map((image) => ({
        url: image.url,
        alt: image.alt,
        sortOrder: image.sortOrder,
      })),
      properties: product.properties.map((property) => ({
        key: property.key,
        value: property.value,
      })),
    };
  }
}
