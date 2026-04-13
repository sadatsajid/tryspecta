import { ApiProperty } from '@nestjs/swagger';

class ProductPropertySwaggerDto {
  @ApiProperty({ example: 'frame_material' })
  key!: string;

  @ApiProperty({ example: 'acetate' })
  value!: string;
}

class ProductImageSwaggerDto {
  @ApiProperty({
    example: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371',
  })
  url!: string;

  @ApiProperty({ example: 'Front view' })
  alt!: string;

  @ApiProperty({ example: 0 })
  sortOrder!: number;
}

class ProductListItemSwaggerDto {
  @ApiProperty({
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({ example: 'aviator-classic' })
  slug!: string;

  @ApiProperty({ example: 'Aviator Classic' })
  name!: string;

  @ApiProperty({ enum: ['sunglasses', 'optical'], example: 'sunglasses' })
  category!: string;

  @ApiProperty({ example: 'Lightweight metal frame.' })
  description!: string;

  @ApiProperty({ example: 19900 })
  priceCents!: number;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiProperty({
    example: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371',
  })
  primaryImageUrl!: string;

  @ApiProperty({ example: 'Product hero' })
  primaryImageAlt!: string;
}

class ProductDetailSwaggerDto extends ProductListItemSwaggerDto {
  @ApiProperty({ type: ProductImageSwaggerDto, isArray: true })
  images!: ProductImageSwaggerDto[];

  @ApiProperty({ type: ProductPropertySwaggerDto, isArray: true })
  properties!: ProductPropertySwaggerDto[];
}

export class ProductsListResponseSwaggerDto {
  @ApiProperty({ type: ProductListItemSwaggerDto, isArray: true })
  items!: ProductListItemSwaggerDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 12 })
  limit!: number;

  @ApiProperty({ example: 0 })
  offset!: number;
}

export class ProductDetailResponseSwaggerDto {
  @ApiProperty({ type: ProductDetailSwaggerDto })
  product!: ProductDetailSwaggerDto;
}
