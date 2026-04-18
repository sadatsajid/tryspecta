import {
  BadRequestException,
  Controller,
  Headers,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { StripeService } from '../../integrations/stripe/stripe.service';
import { CheckoutService } from './checkout.service';

type RawBodyRequest = Request & {
  rawBody?: Buffer;
};

@ApiTags('Webhooks')
@Controller('webhooks')
export class StripeWebhookController {
  constructor(
    private readonly stripeService: StripeService,
    private readonly checkoutService: CheckoutService,
  ) {}

  @Post('stripe')
  @ApiOperation({ summary: 'Stripe webhook receiver' })
  async handleStripeWebhook(
    @Req() req: RawBodyRequest,
    @Headers('stripe-signature') signature: string,
  ): Promise<{ received: true }> {
    if (!req.rawBody || !signature) {
      throw new BadRequestException('Stripe webhook raw body is required');
    }

    const event = this.stripeService.verifyWebhookEvent(req.rawBody, signature);

    if (event.type === 'checkout.session.completed') {
      await this.checkoutService.completeCheckoutSession(event.data.object);
    }

    if (event.type === 'checkout.session.expired') {
      await this.checkoutService.markCheckoutSessionExpired(
        event.data.object.id,
      );
    }

    return { received: true };
  }
}
