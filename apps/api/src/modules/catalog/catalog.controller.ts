import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { ProductDetailResponse, ProductsListResponse } from '@repo/types';
import {
  ProductDetailResponseSchema,
  ProductsListResponseSchema,
} from '@repo/validators';
import {
  ProductDetailResponseSwaggerDto,
  ProductsListResponseSwaggerDto,
} from '../../swagger/dto/catalog-openapi.dto';
import { CatalogService } from './catalog.service';
import { ListProductsQueryDto } from './dto/list-products-query.dto';

@ApiTags('Catalog')
@ApiExtraModels(ProductsListResponseSwaggerDto, ProductDetailResponseSwaggerDto)
@Controller('products')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  @ApiOperation({
    summary: 'List products (paginated, optional category filter)',
  })
  @ApiOkResponse({
    description: 'Paginated catalog list',
    type: ProductsListResponseSwaggerDto,
  })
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
  @ApiOperation({ summary: 'Product detail by URL slug' })
  @ApiParam({ name: 'slug', description: 'Product slug from the catalog' })
  @ApiOkResponse({
    description: 'Product with images and properties',
    type: ProductDetailResponseSwaggerDto,
  })
  async getProductBySlug(
    @Param('slug') slug: string,
  ): Promise<ProductDetailResponse> {
    const result = await this.catalogService.getProductBySlug(slug);
    return ProductDetailResponseSchema.parse(result);
  }
}
