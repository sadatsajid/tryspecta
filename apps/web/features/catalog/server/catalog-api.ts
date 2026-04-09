import 'server-only';

import type {
  ProductCategory,
  ProductDetailResponse,
  ProductsListResponse
} from '@repo/types';
import {
  ProductDetailResponseSchema,
  ProductsListResponseSchema
} from '@repo/validators';
import { apiRequest } from '@/lib/server/api-client';

interface GetProductsOptions {
  category?: ProductCategory;
  limit?: number;
  offset?: number;
}

export async function getProducts(
  options: GetProductsOptions = {}
): Promise<ProductsListResponse> {
  const params = new URLSearchParams();
  if (options.category) {
    params.set('category', options.category);
  }
  if (options.limit) {
    params.set('limit', String(options.limit));
  }
  if (options.offset) {
    params.set('offset', String(options.offset));
  }

  const query = params.toString();
  const response = await apiRequest(`/products${query ? `?${query}` : ''}`, {
    cache: 'no-store'
  });
  const payload: unknown = await response.json();
  return ProductsListResponseSchema.parse(payload);
}

export async function getProductBySlug(
  slug: string
): Promise<ProductDetailResponse> {
  const response = await apiRequest(`/products/${slug}`, {
    cache: 'no-store'
  });
  const payload: unknown = await response.json();
  return ProductDetailResponseSchema.parse(payload);
}
