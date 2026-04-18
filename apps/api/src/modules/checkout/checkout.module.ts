import { Module } from '@nestjs/common';
import { StripeModule } from '../../integrations/stripe/stripe.module';
import { CartModule } from '../cart/cart.module';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { StripeWebhookController } from './stripe-webhook.controller';

@Module({
  imports: [CartModule, StripeModule],
  controllers: [CheckoutController, StripeWebhookController],
  providers: [CheckoutService],
  exports: [CheckoutService],
})
export class CheckoutModule {}
