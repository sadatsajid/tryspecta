import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { CartModule } from './modules/cart/cart.module';
import { CheckoutModule } from './modules/checkout/checkout.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductAssetsModule } from './modules/product-assets/product-assets.module';
import { TryOnModule } from './modules/try-on/try-on.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    CatalogModule,
    CartModule,
    CheckoutModule,
    OrdersModule,
    ProductAssetsModule,
    TryOnModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
