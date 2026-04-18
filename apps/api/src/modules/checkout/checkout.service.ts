import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CheckoutSessionStatus,
  CheckoutSourceType,
  PromoCodeType,
} from '@prisma/client';
import type {
  CartItem,
  CheckoutPreviewResponse,
  CheckoutShippingOption,
  CreateCheckoutSessionResponse,
} from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';
import { CartService } from '../cart/cart.service';
import {
  StripeCheckoutLineItemInput,
  StripeCheckoutSessionCompleted,
  StripeService,
} from '../../integrations/stripe/stripe.service';

const DEFAULT_APP_BASE_URL = 'http://localhost:3000';

const SHIPPING_OPTIONS: CheckoutShippingOption[] = [
  {
    id: 'standard',
    label: 'Standard Shipping',
    description: '3-5 business days',
    amountCents: 795,
    currency: 'USD',
    estimatedDelivery: 'Arrives in 3-5 business days',
  },
  {
    id: 'express',
    label: 'Express Shipping',
    description: '1-2 business days',
    amountCents: 1895,
    currency: 'USD',
    estimatedDelivery: 'Arrives in 1-2 business days',
  },
];

type CheckoutBuildInput = {
  cartId: string | null;
  items: CartItem[];
  mode: CheckoutSourceType;
  promoCode?: string;
  userId: string;
};

type CheckoutComputation = {
  cartId: string | null;
  currency: string;
  discountCents: number;
  items: CartItem[];
  mode: CheckoutSourceType;
  promoCode: string | null;
  subtotalCents: number;
  userId: string;
  user: {
    email: string;
  };
};

function getAppBaseUrl(): string {
  return (
    process.env.APP_BASE_URL ?? process.env.NEXTAUTH_URL ?? DEFAULT_APP_BASE_URL
  );
}

function normalizePromoCode(code?: string): string | undefined {
  const trimmed = code?.trim().toUpperCase();
  return trimmed ? trimmed : undefined;
}

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly stripeService: StripeService,
  ) {}

  async previewFromCart(
    userId: string,
    guestId: string,
    promoCode?: string,
  ): Promise<CheckoutPreviewResponse> {
    const cart = await this.cartService.resolveCartForCheckout(guestId, userId);

    if (!cart || cart.items.length === 0) {
      return {
        checkout: {
          mode: 'cart',
          items: [],
          subtotalCents: 0,
          discountCents: 0,
          totalCents: 0,
          currency: 'USD',
          promoCode: normalizePromoCode(promoCode) ?? null,
          shippingOptions: SHIPPING_OPTIONS,
          taxStatus: 'calculated_at_checkout',
        },
      };
    }

    const computed = await this.buildCheckoutComputation({
      cartId: cart.id,
      items: cart.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        slug: item.product.slug,
        name: item.product.name,
        priceCents: item.quantity ? item.unitPriceCentsSnapshot : 0,
        currency: item.currencySnapshot,
        quantity: item.quantity,
        imageUrl:
          item.product.images[0]?.url ??
          'https://example.com/placeholder-product-image.jpg',
        imageAlt: item.product.images[0]?.alt ?? item.product.name,
      })),
      mode: CheckoutSourceType.cart,
      promoCode,
      userId,
    });

    return this.toPreviewResponse(computed);
  }

  async previewBuyNow(
    userId: string,
    productId: string,
    quantity: number,
    promoCode?: string,
  ): Promise<CheckoutPreviewResponse> {
    const item = await this.loadBuyNowItem(productId, quantity);
    const computed = await this.buildCheckoutComputation({
      cartId: null,
      items: [item],
      mode: CheckoutSourceType.buy_now,
      promoCode,
      userId,
    });

    return this.toPreviewResponse(computed);
  }

  async createSessionFromCart(
    userId: string,
    guestId: string,
    promoCode?: string,
  ): Promise<CreateCheckoutSessionResponse> {
    const cart = await this.cartService.resolveCartForCheckout(guestId, userId);
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    const computed = await this.buildCheckoutComputation({
      cartId: cart.id,
      items: cart.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        slug: item.product.slug,
        name: item.product.name,
        priceCents: item.unitPriceCentsSnapshot,
        currency: item.currencySnapshot,
        quantity: item.quantity,
        imageUrl:
          item.product.images[0]?.url ??
          'https://example.com/placeholder-product-image.jpg',
        imageAlt: item.product.images[0]?.alt ?? item.product.name,
      })),
      mode: CheckoutSourceType.cart,
      promoCode,
      userId,
    });

    return this.createSession(computed);
  }

  async createSessionBuyNow(
    userId: string,
    productId: string,
    quantity: number,
    promoCode?: string,
  ): Promise<CreateCheckoutSessionResponse> {
    const item = await this.loadBuyNowItem(productId, quantity);
    const computed = await this.buildCheckoutComputation({
      cartId: null,
      items: [item],
      mode: CheckoutSourceType.buy_now,
      promoCode,
      userId,
    });

    return this.createSession(computed);
  }

  async completeCheckoutSession(
    stripeSession: StripeCheckoutSessionCompleted,
  ): Promise<void> {
    const checkoutSession = await this.prisma.checkoutSession.findUnique({
      where: {
        stripeCheckoutSessionId: stripeSession.id,
      },
      include: {
        items: true,
      },
    });

    if (!checkoutSession) {
      throw new NotFoundException('Checkout session not found');
    }

    const existingOrder = await this.prisma.order.findUnique({
      where: {
        checkoutSessionId: checkoutSession.id,
      },
    });

    if (existingOrder) {
      return;
    }

    const discountCents = stripeSession.total_details?.amount_discount ?? 0;
    const shippingCents = stripeSession.total_details?.amount_shipping ?? 0;
    const taxCents = stripeSession.total_details?.amount_tax ?? 0;
    const subtotalCents =
      stripeSession.amount_subtotal ?? checkoutSession.subtotalCents;
    const totalCents =
      stripeSession.amount_total ??
      subtotalCents - discountCents + shippingCents + taxCents;

    await this.prisma.$transaction(async (tx) => {
      await tx.checkoutSession.update({
        where: { id: checkoutSession.id },
        data: {
          status: CheckoutSessionStatus.completed,
          stripePaymentIntentId:
            typeof stripeSession.payment_intent === 'string'
              ? stripeSession.payment_intent
              : null,
          completedAt: new Date(),
        },
      });

      await tx.order.create({
        data: {
          userId: checkoutSession.userId,
          checkoutSessionId: checkoutSession.id,
          stripeCheckoutSessionId: stripeSession.id,
          stripePaymentIntentId:
            typeof stripeSession.payment_intent === 'string'
              ? stripeSession.payment_intent
              : null,
          email:
            stripeSession.customer_details?.email ??
            (
              await tx.user.findUniqueOrThrow({
                where: { id: checkoutSession.userId },
                select: { email: true },
              })
            ).email,
          currency: checkoutSession.currency,
          subtotalCents,
          discountCents,
          shippingCents,
          taxCents,
          totalCents,
          shippingOptionLabel: this.resolveShippingOptionLabel(shippingCents),
          ...(stripeSession.shipping_details?.address
            ? {
                shippingAddressSnapshot: {
                  name: stripeSession.shipping_details.name ?? null,
                  line1: stripeSession.shipping_details.address.line1 ?? null,
                  line2: stripeSession.shipping_details.address.line2 ?? null,
                  city: stripeSession.shipping_details.address.city ?? null,
                  state: stripeSession.shipping_details.address.state ?? null,
                  postalCode:
                    stripeSession.shipping_details.address.postal_code ?? null,
                  country:
                    stripeSession.shipping_details.address.country ?? null,
                },
              }
            : {}),
          items: {
            create: checkoutSession.items.map((item) => ({
              productId: item.productId,
              slugSnapshot: item.slugSnapshot,
              nameSnapshot: item.nameSnapshot,
              unitPriceCentsSnapshot: item.unitPriceCentsSnapshot,
              currencySnapshot: item.currencySnapshot,
              quantity: item.quantity,
              imageUrlSnapshot: item.imageUrlSnapshot,
              imageAltSnapshot: item.imageAltSnapshot,
            })),
          },
        },
      });
    });

    if (checkoutSession.cartId) {
      await this.cartService.markCartCheckedOut(checkoutSession.cartId);
    }
  }

  async markCheckoutSessionExpired(
    stripeCheckoutSessionId: string,
  ): Promise<void> {
    await this.prisma.checkoutSession.updateMany({
      where: {
        stripeCheckoutSessionId,
        status: CheckoutSessionStatus.pending,
      },
      data: {
        status: CheckoutSessionStatus.expired,
      },
    });
  }

  private async createSession(
    computed: CheckoutComputation,
  ): Promise<CreateCheckoutSessionResponse> {
    const record = await this.prisma.checkoutSession.create({
      data: {
        userId: computed.userId,
        cartId: computed.cartId,
        sourceType: computed.mode,
        promoCode: computed.promoCode,
        currency: computed.currency,
        subtotalCents: computed.subtotalCents,
        discountCents: computed.discountCents,
        items: {
          create: computed.items.map((item) => ({
            productId: item.productId,
            slugSnapshot: item.slug,
            nameSnapshot: item.name,
            unitPriceCentsSnapshot: item.priceCents,
            currencySnapshot: item.currency,
            quantity: item.quantity,
            imageUrlSnapshot: item.imageUrl,
            imageAltSnapshot: item.imageAlt,
          })),
        },
      },
    });

    try {
      const stripeSession = await this.stripeService.createCheckoutSession({
        cancelUrl: this.buildCancelUrl(computed),
        clientReferenceId: record.id,
        customerEmail: computed.user.email,
        lineItems: this.buildStripeLineItems(
          computed.items,
          computed.discountCents,
        ),
        metadata: {
          checkoutSessionId: record.id,
          sourceType: computed.mode,
        },
        shippingOptions: SHIPPING_OPTIONS.map((option) => ({
          label: option.label,
          amountCents: option.amountCents,
          currency: option.currency,
          minimumBusinessDays: option.id === 'express' ? 1 : 3,
          maximumBusinessDays: option.id === 'express' ? 2 : 5,
        })),
        successUrl: `${getAppBaseUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      });

      await this.prisma.checkoutSession.update({
        where: { id: record.id },
        data: {
          stripeCheckoutSessionId: stripeSession.id,
        },
      });

      return {
        checkoutUrl: stripeSession.url!,
      };
    } catch (error) {
      await this.prisma.checkoutSession.update({
        where: { id: record.id },
        data: {
          status: CheckoutSessionStatus.failed,
        },
      });

      throw error;
    }
  }

  private buildCancelUrl(computed: CheckoutComputation): string {
    const url = new URL('/checkout', getAppBaseUrl());
    if (computed.mode === CheckoutSourceType.buy_now) {
      const item = computed.items[0];
      url.searchParams.set('mode', 'buy-now');
      url.searchParams.set('productId', item.productId);
      url.searchParams.set('quantity', String(item.quantity));
    }
    if (computed.promoCode) {
      url.searchParams.set('promoCode', computed.promoCode);
    }
    url.searchParams.set('cancelled', '1');
    return url.toString();
  }

  private async buildCheckoutComputation(
    input: CheckoutBuildInput,
  ): Promise<CheckoutComputation> {
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: {
        email: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const repricedItems = await this.repriceItems(input.items);
    const subtotalCents = repricedItems.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0,
    );
    const promoCode = normalizePromoCode(input.promoCode);
    const discountCents = promoCode
      ? await this.resolveDiscountCents(promoCode, subtotalCents)
      : 0;

    return {
      cartId: input.cartId,
      currency: repricedItems[0]?.currency ?? 'USD',
      discountCents,
      items: repricedItems,
      mode: input.mode,
      promoCode: promoCode ?? null,
      subtotalCents,
      user,
      userId: input.userId,
    };
  }

  private async loadBuyNowItem(
    productId: string,
    quantity: number,
  ): Promise<CartItem> {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
      include: {
        images: {
          orderBy: { sortOrder: 'asc' },
          take: 1,
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      id: `buy-now-${product.id}`,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      currency: product.currency,
      quantity,
      imageUrl:
        product.images[0]?.url ??
        'https://example.com/placeholder-product-image.jpg',
      imageAlt: product.images[0]?.alt ?? product.name,
    };
  }

  private async repriceItems(items: CartItem[]): Promise<CartItem[]> {
    const productIds = items.map((item) => item.productId);
    if (productIds.length === 0) {
      return [];
    }

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
      },
      include: {
        images: {
          orderBy: { sortOrder: 'asc' },
          take: 1,
        },
      },
    });

    if (products.length !== productIds.length) {
      throw new NotFoundException(
        'One or more products in your cart are no longer available',
      );
    }

    const productsById = new Map(
      products.map((product) => [product.id, product] as const),
    );

    return items.map((item) => {
      const product = productsById.get(item.productId);
      if (!product) {
        throw new NotFoundException(
          'One or more products in your cart are no longer available',
        );
      }

      return {
        ...item,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        currency: product.currency,
        imageUrl:
          product.images[0]?.url ??
          'https://example.com/placeholder-product-image.jpg',
        imageAlt: product.images[0]?.alt ?? product.name,
      };
    });
  }

  private async resolveDiscountCents(
    code: string,
    subtotalCents: number,
  ): Promise<number> {
    const promoCode = await this.prisma.promoCode.findUnique({
      where: { code },
    });

    if (!promoCode || !promoCode.isActive) {
      throw new BadRequestException('Promo code is invalid or inactive');
    }

    if (promoCode.type === PromoCodeType.percentage) {
      return Math.floor(subtotalCents * ((promoCode.percentageOff ?? 0) / 100));
    }

    return Math.min(subtotalCents, promoCode.amountOffCents ?? 0);
  }

  private toPreviewResponse(
    computed: CheckoutComputation,
  ): CheckoutPreviewResponse {
    return {
      checkout: {
        mode: computed.mode,
        items: computed.items,
        subtotalCents: computed.subtotalCents,
        discountCents: computed.discountCents,
        totalCents: Math.max(
          0,
          computed.subtotalCents - computed.discountCents,
        ),
        currency: computed.currency,
        promoCode: computed.promoCode,
        shippingOptions: SHIPPING_OPTIONS,
        taxStatus: 'calculated_at_checkout',
      },
    };
  }

  private buildStripeLineItems(
    items: CartItem[],
    discountCents: number,
  ): StripeCheckoutLineItemInput[] {
    const itemSubtotals = items.map((item) => item.priceCents * item.quantity);
    const subtotalCents = itemSubtotals.reduce((sum, value) => sum + value, 0);
    let remainingDiscount = discountCents;

    return items.flatMap((item, index) => {
      const itemSubtotal = item.priceCents * item.quantity;
      const lineDiscount =
        index === items.length - 1
          ? remainingDiscount
          : Math.floor((discountCents * itemSubtotal) / subtotalCents);
      remainingDiscount -= lineDiscount;

      const basePerUnitDiscount = Math.floor(lineDiscount / item.quantity);
      const extraDiscountedUnits = lineDiscount % item.quantity;
      const regularUnits = item.quantity - extraDiscountedUnits;
      const lineItems: StripeCheckoutLineItemInput[] = [];

      if (regularUnits > 0) {
        lineItems.push({
          name: item.name,
          imageUrl: item.imageUrl,
          currency: item.currency,
          unitAmountCents: item.priceCents - basePerUnitDiscount,
          quantity: regularUnits,
        });
      }

      if (extraDiscountedUnits > 0) {
        lineItems.push({
          name: item.name,
          imageUrl: item.imageUrl,
          currency: item.currency,
          unitAmountCents: item.priceCents - basePerUnitDiscount - 1,
          quantity: extraDiscountedUnits,
        });
      }

      return lineItems;
    });
  }

  private resolveShippingOptionLabel(shippingCents: number): string | null {
    return (
      SHIPPING_OPTIONS.find((option) => option.amountCents === shippingCents)
        ?.label ?? null
    );
  }
}
