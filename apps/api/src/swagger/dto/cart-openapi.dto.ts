import { ApiProperty } from '@nestjs/swagger';

class CartItemSwaggerDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ example: 'aviator-classic' })
  slug!: string;

  @ApiProperty({ example: 'Aviator Classic' })
  name!: string;

  @ApiProperty({ example: 19900 })
  priceCents!: number;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiProperty({ example: 1 })
  quantity!: number;

  @ApiProperty({
    example: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371',
  })
  imageUrl!: string;

  @ApiProperty({ example: 'Product hero' })
  imageAlt!: string;
}

class CartSwaggerDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: CartItemSwaggerDto, isArray: true })
  items!: CartItemSwaggerDto[];

  @ApiProperty({ example: 19900 })
  subtotalCents!: number;

  @ApiProperty({ example: 'USD' })
  currency!: string;

  @ApiProperty({ example: 1 })
  totalItems!: number;
}

export class CartResponseSwaggerDto {
  @ApiProperty({ type: CartSwaggerDto })
  cart!: CartSwaggerDto;
}

export class BuyNowResponseSwaggerDto {
  @ApiProperty({ type: CartSwaggerDto })
  cart!: CartSwaggerDto;

  @ApiProperty({
    example: 'https://checkout.stripe.com/c/pay/cs_test_xxx',
    description: 'Stripe Checkout session URL',
  })
  checkoutUrl!: string;
}
