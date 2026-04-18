import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface StripeCheckoutLineItemInput {
  name: string;
  imageUrl?: string;
  currency: string;
  unitAmountCents: number;
  quantity: number;
}

export interface StripeShippingOptionInput {
  label: string;
  amountCents: number;
  currency: string;
  minimumBusinessDays: number;
  maximumBusinessDays: number;
}

export interface CreateStripeCheckoutSessionInput {
  cancelUrl: string;
  clientReferenceId: string;
  customerEmail: string;
  lineItems: StripeCheckoutLineItemInput[];
  metadata: Record<string, string>;
  shippingOptions: StripeShippingOptionInput[];
  successUrl: string;
}

export interface StripeCheckoutSessionResource {
  id: string;
  url: string | null;
}

export interface StripeCheckoutSessionCompleted {
  id: string;
  payment_intent: string | null;
  customer_details?: {
    email?: string | null;
  } | null;
  total_details?: {
    amount_discount?: number | null;
    amount_shipping?: number | null;
    amount_tax?: number | null;
  } | null;
  amount_subtotal?: number | null;
  amount_total?: number | null;
  shipping_details?: {
    name?: string | null;
    address?: {
      line1?: string | null;
      line2?: string | null;
      city?: string | null;
      state?: string | null;
      postal_code?: string | null;
      country?: string | null;
    } | null;
  } | null;
}

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data: {
    object: StripeCheckoutSessionCompleted;
  };
}

interface StripeApiErrorResponse {
  error?: {
    message?: string;
  };
}

const STRIPE_API_BASE_URL = 'https://api.stripe.com/v1';
const WEBHOOK_TOLERANCE_SECONDS = 300;

function readStripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new InternalServerErrorException(
      'STRIPE_SECRET_KEY is required for checkout',
    );
  }
  return key;
}

function readStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new InternalServerErrorException(
      'STRIPE_WEBHOOK_SECRET is required for Stripe webhooks',
    );
  }
  return secret;
}

function appendLineItems(
  params: URLSearchParams,
  lineItems: StripeCheckoutLineItemInput[],
): void {
  lineItems.forEach((item, index) => {
    const prefix = `line_items[${index}]`;
    params.set(`${prefix}[price_data][currency]`, item.currency.toLowerCase());
    params.set(`${prefix}[price_data][product_data][name]`, item.name);
    if (item.imageUrl) {
      params.set(
        `${prefix}[price_data][product_data][images][0]`,
        item.imageUrl,
      );
    }
    params.set(
      `${prefix}[price_data][unit_amount]`,
      String(item.unitAmountCents),
    );
    params.set(`${prefix}[quantity]`, String(item.quantity));
  });
}

function appendShippingOptions(
  params: URLSearchParams,
  shippingOptions: StripeShippingOptionInput[],
): void {
  shippingOptions.forEach((option, index) => {
    const prefix = `shipping_options[${index}][shipping_rate_data]`;
    params.set(`${prefix}[type]`, 'fixed_amount');
    params.set(`${prefix}[display_name]`, option.label);
    params.set(`${prefix}[fixed_amount][amount]`, String(option.amountCents));
    params.set(
      `${prefix}[fixed_amount][currency]`,
      option.currency.toLowerCase(),
    );
    params.set(`${prefix}[delivery_estimate][minimum][unit]`, 'business_day');
    params.set(
      `${prefix}[delivery_estimate][minimum][value]`,
      String(option.minimumBusinessDays),
    );
    params.set(`${prefix}[delivery_estimate][maximum][unit]`, 'business_day');
    params.set(
      `${prefix}[delivery_estimate][maximum][value]`,
      String(option.maximumBusinessDays),
    );
  });
}

function parseStripeSignature(signatureHeader: string): {
  timestamp: number;
  signatures: string[];
} {
  const parts = signatureHeader.split(',');
  const values = new Map<string, string[]>();

  for (const part of parts) {
    const [key, value] = part.split('=');
    if (!key || !value) {
      continue;
    }

    const existing = values.get(key) ?? [];
    existing.push(value);
    values.set(key, existing);
  }

  const timestamp = Number(values.get('t')?.[0] ?? '');
  const signatures = values.get('v1') ?? [];

  return {
    timestamp,
    signatures,
  };
}

@Injectable()
export class StripeService {
  async createCheckoutSession(
    input: CreateStripeCheckoutSessionInput,
  ): Promise<StripeCheckoutSessionResource> {
    const body = new URLSearchParams();
    body.set('mode', 'payment');
    body.set('success_url', input.successUrl);
    body.set('cancel_url', input.cancelUrl);
    body.set('client_reference_id', input.clientReferenceId);
    body.set('customer_email', input.customerEmail);
    body.set('automatic_tax[enabled]', 'true');
    body.set('billing_address_collection', 'required');
    body.set('shipping_address_collection[allowed_countries][0]', 'US');
    body.set('submit_type', 'pay');

    Object.entries(input.metadata).forEach(([key, value]) => {
      body.set(`metadata[${key}]`, value);
    });

    appendLineItems(body, input.lineItems);
    appendShippingOptions(body, input.shippingOptions);

    const response = await fetch(`${STRIPE_API_BASE_URL}/checkout/sessions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${readStripeSecretKey()}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const payload = (await response.json()) as
      | StripeCheckoutSessionResource
      | StripeApiErrorResponse;

    if (!response.ok) {
      const errorPayload = payload as StripeApiErrorResponse;
      throw new InternalServerErrorException(
        errorPayload.error?.message ??
          'Unable to create Stripe checkout session',
      );
    }

    const sessionPayload = payload as StripeCheckoutSessionResource;

    if (!sessionPayload.url) {
      throw new InternalServerErrorException(
        'Stripe checkout session did not return a checkout URL',
      );
    }

    return sessionPayload;
  }

  verifyWebhookEvent(
    rawBody: Buffer,
    signatureHeader: string,
  ): StripeWebhookEvent {
    const { timestamp, signatures } = parseStripeSignature(signatureHeader);

    if (!Number.isFinite(timestamp) || signatures.length === 0) {
      throw new InternalServerErrorException(
        'Stripe webhook signature is malformed',
      );
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSeconds - timestamp) > WEBHOOK_TOLERANCE_SECONDS) {
      throw new InternalServerErrorException(
        'Stripe webhook signature has expired',
      );
    }

    const payload = `${timestamp}.${rawBody.toString('utf8')}`;
    const expected = createHmac('sha256', readStripeWebhookSecret())
      .update(payload)
      .digest('hex');

    const expectedBuffer = Buffer.from(expected);
    const isMatch = signatures.some((candidate) => {
      const candidateBuffer = Buffer.from(candidate);
      return (
        candidateBuffer.length === expectedBuffer.length &&
        timingSafeEqual(candidateBuffer, expectedBuffer)
      );
    });

    if (!isMatch) {
      throw new InternalServerErrorException(
        'Stripe webhook signature verification failed',
      );
    }

    return JSON.parse(rawBody.toString('utf8')) as StripeWebhookEvent;
  }
}
