import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { BuyNowResponse, CartResponse } from '@repo/types';
import { BuyNowResponseSchema, CartResponseSchema } from '@repo/validators';
import {
  BuyNowResponseSwaggerDto,
  CartResponseSwaggerDto,
} from '../../swagger/dto/cart-openapi.dto';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { BuyNowDto } from './dto/buy-now.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartService } from './cart.service';

@ApiTags('Cart')
@ApiExtraModels(CartResponseSwaggerDto, BuyNowResponseSwaggerDto)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Current cart for guest' })
  @ApiOkResponse({
    description: 'Cart with line items',
    type: CartResponseSwaggerDto,
  })
  async getCart(@Headers('x-guest-id') guestId: string): Promise<CartResponse> {
    return CartResponseSchema.parse(await this.cartService.getCart(guestId));
  }

  @Post('items')
  @ApiOperation({ summary: 'Add or merge a line item' })
  @ApiOkResponse({
    description: 'Updated cart',
    type: CartResponseSwaggerDto,
  })
  async addItem(
    @Headers('x-guest-id') guestId: string,
    @Body() dto: AddCartItemDto,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(
      await this.cartService.addItem(guestId, dto.productId, dto.quantity),
    );
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update line item quantity' })
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated cart',
    type: CartResponseSwaggerDto,
  })
  async updateItem(
    @Headers('x-guest-id') guestId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(
      await this.cartService.updateItem(guestId, itemId, dto.quantity),
    );
  }

  @Delete('items')
  @ApiOperation({ summary: 'Remove all line items' })
  @ApiOkResponse({
    description: 'Updated cart',
    type: CartResponseSwaggerDto,
  })
  async clearItems(
    @Headers('x-guest-id') guestId: string,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(await this.cartService.clearItems(guestId));
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove a line item' })
  @ApiParam({ name: 'itemId', format: 'uuid' })
  @ApiOkResponse({
    description: 'Updated cart',
    type: CartResponseSwaggerDto,
  })
  async removeItem(
    @Headers('x-guest-id') guestId: string,
    @Param('itemId') itemId: string,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(
      await this.cartService.removeItem(guestId, itemId),
    );
  }

  @Post('buy-now')
  @ApiOperation({ summary: 'Checkout single SKU (returns Stripe URL)' })
  @ApiOkResponse({
    description: 'Cart snapshot and redirect URL',
    type: BuyNowResponseSwaggerDto,
  })
  async buyNow(
    @Headers('x-guest-id') guestId: string,
    @Body() dto: BuyNowDto,
  ): Promise<BuyNowResponse> {
    return BuyNowResponseSchema.parse(
      await this.cartService.buyNow(guestId, dto.productId, dto.quantity),
    );
  }
}
