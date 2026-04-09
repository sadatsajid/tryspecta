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
import type { BuyNowResponse, CartResponse } from '@repo/types';
import { BuyNowResponseSchema, CartResponseSchema } from '@repo/validators';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { BuyNowDto } from './dto/buy-now.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartService } from './cart.service';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@Headers('x-guest-id') guestId: string): Promise<CartResponse> {
    return CartResponseSchema.parse(await this.cartService.getCart(guestId));
  }

  @Post('items')
  async addItem(
    @Headers('x-guest-id') guestId: string,
    @Body() dto: AddCartItemDto,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(
      await this.cartService.addItem(guestId, dto.productId, dto.quantity),
    );
  }

  @Patch('items/:itemId')
  async updateItem(
    @Headers('x-guest-id') guestId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(
      await this.cartService.updateItem(guestId, itemId, dto.quantity),
    );
  }

  @Delete('items/:itemId')
  async removeItem(
    @Headers('x-guest-id') guestId: string,
    @Param('itemId') itemId: string,
  ): Promise<CartResponse> {
    return CartResponseSchema.parse(
      await this.cartService.removeItem(guestId, itemId),
    );
  }

  @Post('buy-now')
  async buyNow(
    @Headers('x-guest-id') guestId: string,
    @Body() dto: BuyNowDto,
  ): Promise<BuyNowResponse> {
    return BuyNowResponseSchema.parse(
      await this.cartService.buyNow(guestId, dto.productId, dto.quantity),
    );
  }
}
