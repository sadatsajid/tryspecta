import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CartStatus, Prisma } from '@prisma/client';
import type { BuyNowResponse, Cart, CartResponse } from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(guestId: string): Promise<CartResponse> {
    const cart = await this.findOrCreateActiveGuestCart(guestId);
    return { cart: this.mapCart(cart) };
  }

  async addItem(
    guestId: string,
    productId: string,
    quantity: number,
  ): Promise<CartResponse> {
    const [cart, product] = await Promise.all([
      this.findOrCreateActiveGuestCart(guestId),
      this.prisma.product.findFirst({
        where: { id: productId, isActive: true },
        include: {
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
      }),
    ]);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      update: {
        quantity: {
          increment: quantity,
        },
        unitPriceCentsSnapshot: product.priceCents,
        currencySnapshot: product.currency,
      },
      create: {
        cartId: cart.id,
        productId,
        quantity,
        unitPriceCentsSnapshot: product.priceCents,
        currencySnapshot: product.currency,
      },
    });

    return this.getCart(guestId);
  }

  async resolveCartForCheckout(
    guestId: string,
    userId: string,
  ): Promise<CartWithItems | null> {
    if (!userId) {
      throw new BadRequestException('User identity is required');
    }

    const guestCart = guestId
      ? await this.findActiveCart({
          guestId,
          include: cartInclude,
        })
      : null;
    const userCart = await this.findActiveCart({
      userId,
      include: cartInclude,
    });

    if (!guestCart && !userCart) {
      return null;
    }

    if (!guestCart && userCart) {
      if (!userCart.guestId && guestId) {
        await this.prisma.cart.update({
          where: { id: userCart.id },
          data: { guestId },
        });

        return this.findActiveCart({
          userId,
          include: cartInclude,
        });
      }

      return userCart;
    }

    if (guestCart && !userCart) {
      await this.prisma.cart.update({
        where: { id: guestCart.id },
        data: { userId, guestId },
      });

      return this.findActiveCart({
        userId,
        include: cartInclude,
      });
    }

    if (!guestCart || !userCart) {
      return null;
    }

    if (guestCart.id === userCart.id) {
      if (!userCart.guestId && guestId) {
        await this.prisma.cart.update({
          where: { id: userCart.id },
          data: { guestId },
        });

        return this.findActiveCart({
          userId,
          include: cartInclude,
        });
      }

      return userCart;
    }

    await this.prisma.$transaction(async (tx) => {
      for (const item of guestCart.items) {
        await tx.cartItem.upsert({
          where: {
            cartId_productId: {
              cartId: userCart.id,
              productId: item.productId,
            },
          },
          update: {
            quantity: {
              increment: item.quantity,
            },
            unitPriceCentsSnapshot: item.unitPriceCentsSnapshot,
            currencySnapshot: item.currencySnapshot,
          },
          create: {
            cartId: userCart.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPriceCentsSnapshot: item.unitPriceCentsSnapshot,
            currencySnapshot: item.currencySnapshot,
          },
        });
      }

      await tx.cart.update({
        where: { id: userCart.id },
        data: { guestId },
      });

      await tx.cart.update({
        where: { id: guestCart.id },
        data: {
          status: CartStatus.abandoned,
          userId,
        },
      });
    });

    return this.findActiveCart({
      userId,
      include: cartInclude,
    });
  }

  async markCartCheckedOut(cartId: string): Promise<void> {
    await this.prisma.cart.update({
      where: { id: cartId },
      data: { status: CartStatus.checked_out },
    });
  }

  async updateItem(
    guestId: string,
    itemId: string,
    quantity: number,
  ): Promise<CartResponse> {
    const cart = await this.findOrCreateActiveGuestCart(guestId);
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('Cart item not found');
    }

    await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });

    return this.getCart(guestId);
  }

  async removeItem(guestId: string, itemId: string): Promise<CartResponse> {
    const cart = await this.findOrCreateActiveGuestCart(guestId);
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.cartId !== cart.id) {
      throw new NotFoundException('Cart item not found');
    }

    await this.prisma.cartItem.delete({
      where: { id: item.id },
    });

    return this.getCart(guestId);
  }

  async clearItems(guestId: string): Promise<CartResponse> {
    const cart = await this.findOrCreateActiveGuestCart(guestId);

    await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return this.getCart(guestId);
  }

  async buyNow(
    guestId: string,
    productId: string,
    quantity: number,
  ): Promise<BuyNowResponse> {
    const cartResponse = await this.addItem(guestId, productId, quantity);
    return {
      cart: cartResponse.cart,
      checkoutUrl: '/checkout',
    };
  }

  private findActiveCart<TInclude extends Prisma.CartInclude | undefined>({
    guestId,
    userId,
    include,
  }: {
    guestId?: string;
    userId?: string;
    include?: TInclude;
  }): Promise<Prisma.CartGetPayload<{
    include: TInclude;
  }> | null> {
    return this.prisma.cart.findFirst({
      where: {
        ...(guestId ? { guestId } : {}),
        ...(userId ? { userId } : {}),
        status: CartStatus.active,
      },
      orderBy: { createdAt: 'desc' },
      include,
    }) as Promise<Prisma.CartGetPayload<{
      include: TInclude;
    }> | null>;
  }

  private async findOrCreateActiveGuestCart(
    guestId: string,
  ): Promise<CartWithItems> {
    if (!guestId) {
      throw new BadRequestException('Guest identity is required');
    }

    const existing = await this.findActiveCart({
      guestId,
      include: cartInclude,
    });

    if (existing) {
      return existing;
    }

    return this.prisma.cart.create({
      data: {
        guestId,
        status: CartStatus.active,
      },
      include: cartInclude,
    });
  }

  private mapCart(cart: CartWithItems): Cart {
    const items = cart.items.map((item) => ({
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
    }));

    const subtotalCents = items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0,
    );
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
      id: cart.id,
      items,
      subtotalCents,
      currency: items[0]?.currency ?? 'USD',
      totalItems,
    };
  }
}

const cartInclude = Prisma.validator<Prisma.CartInclude>()({
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        include: {
          images: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
        },
      },
    },
  },
});

type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartInclude }>;
