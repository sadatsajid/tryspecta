import { Controller, Get, Param, Query } from '@nestjs/common';
import type { ProductDetailResponse, ProductsListResponse } from '@repo/types';
import {
  ProductDetailResponseSchema,
  ProductsListResponseSchema,
} from '@repo/validators';
import { CatalogService } from './catalog.service';
import { ListProductsQueryDto } from './dto/list-products-query.dto';

@Controller('products')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  async listProducts(
    @Query() query: ListProductsQueryDto,
  ): Promise<ProductsListResponse> {
    const result = await this.catalogService.listProducts({
      category: query.category,
      limit: query.limit ?? 12,
      offset: query.offset ?? 0,
    });

    return ProductsListResponseSchema.parse(result);
  }

  @Get(':slug')
  async getProductBySlug(
    @Param('slug') slug: string,
  ): Promise<ProductDetailResponse> {
    const result = await this.catalogService.getProductBySlug(slug);
    return ProductDetailResponseSchema.parse(result);
  }
}
