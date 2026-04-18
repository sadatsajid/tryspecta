import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type {
  MeResponse,
  OrderByCheckoutSessionResponse,
  OrderDetailResponse,
  OrdersListResponse,
} from '@repo/types';
import {
  OrderByCheckoutSessionResponseSchema,
  OrderDetailResponseSchema,
  OrdersListResponseSchema,
} from '@repo/validators';
import type { Request } from 'express';
import { OrdersService } from './orders.service';

type RequestWithMe = Request & { user: MeResponse };

@ApiTags('Orders')
@ApiBearerAuth('bearer')
@Controller('orders')
@UseGuards(AuthGuard('jwt'))
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List orders for the authenticated user' })
  @ApiOkResponse({ description: 'Orders list' })
  async listOrders(@Req() req: RequestWithMe): Promise<OrdersListResponse> {
    return OrdersListResponseSchema.parse(
      await this.ordersService.listOrders(req.user.id),
    );
  }

  @Get('by-checkout-session/:sessionId')
  @ApiOperation({
    summary: 'Resolve an order from a Stripe checkout session id',
  })
  @ApiOkResponse({ description: 'Processing or completed order result' })
  async getOrderByCheckoutSession(
    @Req() req: RequestWithMe,
    @Param('sessionId') sessionId: string,
  ): Promise<OrderByCheckoutSessionResponse> {
    return OrderByCheckoutSessionResponseSchema.parse(
      await this.ordersService.getOrderByCheckoutSessionId(
        req.user.id,
        sessionId,
      ),
    );
  }

  @Get(':orderId')
  @ApiOperation({ summary: 'Get an order for the authenticated user' })
  @ApiOkResponse({ description: 'Order detail' })
  async getOrder(
    @Req() req: RequestWithMe,
    @Param('orderId') orderId: string,
  ): Promise<OrderDetailResponse> {
    return OrderDetailResponseSchema.parse(
      await this.ordersService.getOrder(req.user.id, orderId),
    );
  }
}
