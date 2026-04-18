import {
  Body,
  Controller,
  Headers,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type {
  CheckoutPreviewResponse,
  CreateCheckoutSessionResponse,
  MeResponse,
} from '@repo/types';
import {
  CheckoutPreviewResponseSchema,
  CreateCheckoutSessionResponseSchema,
} from '@repo/validators';
import type { Request } from 'express';
import { CheckoutCartDto } from './dto/checkout-cart.dto';
import { CheckoutBuyNowDto } from './dto/checkout-buy-now.dto';
import { CheckoutService } from './checkout.service';

type RequestWithMe = Request & { user: MeResponse };

@ApiTags('Checkout')
@ApiBearerAuth('bearer')
@Controller('checkout')
@UseGuards(AuthGuard('jwt'))
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('preview/from-cart')
  @ApiOperation({ summary: 'Preview checkout totals from the active cart' })
  @ApiOkResponse({ description: 'Checkout preview' })
  async previewFromCart(
    @Req() req: RequestWithMe,
    @Headers('x-guest-id') guestId: string,
    @Body() dto: CheckoutCartDto,
  ): Promise<CheckoutPreviewResponse> {
    return CheckoutPreviewResponseSchema.parse(
      await this.checkoutService.previewFromCart(
        req.user.id,
        guestId,
        dto.promoCode,
      ),
    );
  }

  @Post('preview/buy-now')
  @ApiOperation({ summary: 'Preview direct checkout for a single product' })
  @ApiOkResponse({ description: 'Checkout preview' })
  async previewBuyNow(
    @Req() req: RequestWithMe,
    @Body() dto: CheckoutBuyNowDto,
  ): Promise<CheckoutPreviewResponse> {
    return CheckoutPreviewResponseSchema.parse(
      await this.checkoutService.previewBuyNow(
        req.user.id,
        dto.productId,
        dto.quantity,
        dto.promoCode,
      ),
    );
  }

  @Post('session/from-cart')
  @ApiOperation({
    summary: 'Create a Stripe Checkout Session from the active cart',
  })
  @ApiOkResponse({ description: 'Stripe checkout URL' })
  async createSessionFromCart(
    @Req() req: RequestWithMe,
    @Headers('x-guest-id') guestId: string,
    @Body() dto: CheckoutCartDto,
  ): Promise<CreateCheckoutSessionResponse> {
    return CreateCheckoutSessionResponseSchema.parse(
      await this.checkoutService.createSessionFromCart(
        req.user.id,
        guestId,
        dto.promoCode,
      ),
    );
  }

  @Post('session/buy-now')
  @ApiOperation({
    summary: 'Create a Stripe Checkout Session for buy-now flow',
  })
  @ApiOkResponse({ description: 'Stripe checkout URL' })
  async createSessionBuyNow(
    @Req() req: RequestWithMe,
    @Body() dto: CheckoutBuyNowDto,
  ): Promise<CreateCheckoutSessionResponse> {
    return CreateCheckoutSessionResponseSchema.parse(
      await this.checkoutService.createSessionBuyNow(
        req.user.id,
        dto.productId,
        dto.quantity,
        dto.promoCode,
      ),
    );
  }
}
