import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InvoicesController, OrderController } from './controllers/order.controller';
import { OrderService } from './service/order.service';
import { Order, OrderSchema } from './schema/order.schema';
import { CartModule } from './cart.module';
import { AuthModule } from './auth.module';

@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: Order.name, schema: OrderSchema }],
      'estore'
    ),
    CartModule,
    AuthModule,
  ],
  controllers: [OrderController, InvoicesController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
