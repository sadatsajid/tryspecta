import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  OrderByCheckoutSessionResponse,
  OrderDetailResponse,
  OrderSummary,
  OrdersListResponse,
} from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async listOrders(userId: string): Promise<OrdersListResponse> {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { placedAt: 'desc' },
    });

    return {
      items: orders.map((order) => this.mapOrder(order)),
    };
  }

  async getOrder(
    userId: string,
    orderId: string,
  ): Promise<OrderDetailResponse> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return {
      order: this.mapOrder(order),
    };
  }

  async getOrderByCheckoutSessionId(
    userId: string,
    stripeCheckoutSessionId: string,
  ): Promise<OrderByCheckoutSessionResponse> {
    const order = await this.prisma.order.findFirst({
      where: {
        userId,
        stripeCheckoutSessionId,
      },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (order) {
      return {
        status: 'ready',
        order: this.mapOrder(order),
      };
    }

    const checkoutSession = await this.prisma.checkoutSession.findFirst({
      where: {
        userId,
        stripeCheckoutSessionId,
      },
    });

    if (!checkoutSession) {
      throw new NotFoundException('Checkout session not found');
    }

    return {
      status: 'processing',
      order: null,
    };
  }

  private mapOrder(order: {
    id: string;
    status: 'paid';
    email: string;
    currency: string;
    subtotalCents: number;
    discountCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    shippingOptionLabel: string | null;
    shippingAddressSnapshot: unknown;
    placedAt: Date;
    items: Array<{
      id: string;
      productId: string;
      slugSnapshot: string;
      nameSnapshot: string;
      unitPriceCentsSnapshot: number;
      currencySnapshot: string;
      quantity: number;
      imageUrlSnapshot: string;
      imageAltSnapshot: string;
    }>;
  }): OrderSummary {
    const shippingAddress =
      order.shippingAddressSnapshot &&
      typeof order.shippingAddressSnapshot === 'object'
        ? (order.shippingAddressSnapshot as OrderSummary['shippingAddress'])
        : null;

    return {
      id: order.id,
      status: order.status,
      email: order.email,
      currency: order.currency,
      subtotalCents: order.subtotalCents,
      discountCents: order.discountCents,
      shippingCents: order.shippingCents,
      taxCents: order.taxCents,
      totalCents: order.totalCents,
      shippingOptionLabel: order.shippingOptionLabel,
      shippingAddress,
      placedAt: order.placedAt.toISOString(),
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        slug: item.slugSnapshot,
        name: item.nameSnapshot,
        unitPriceCents: item.unitPriceCentsSnapshot,
        currency: item.currencySnapshot,
        quantity: item.quantity,
        imageUrl: item.imageUrlSnapshot,
        imageAlt: item.imageAltSnapshot,
      })),
    };
  }
}
