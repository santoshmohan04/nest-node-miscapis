import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import { Order, OrderDocument } from '../schema/order.schema';
import { CreateOrderDto, OrderResponseDto, PreviewOrderDto, OrderPreviewResponseDto } from '../dto/order.dto';
import { CartService } from './cart.service';
import { PaginationQueryDto, PaginatedResponseDto } from '../dto/pagination-query.dto';

@Injectable()
export class OrderService {
  constructor(
    @InjectModel(Order.name, 'estore') private orderModel: Model<OrderDocument>,
    private cartService: CartService,
  ) {}

  async createOrder(
    userId: string,
    createOrderDto: CreateOrderDto,
  ): Promise<{ message: string; orderId: string }> {
    const newOrder = new this.orderModel({
      userId: new Types.ObjectId(userId),
      items: createOrderDto.items,
      total: createOrderDto.total,
      date: new Date(),
      status: 'pending',
    });

    await newOrder.save();

    // Clear the user's cart after successful order
    await this.cartService.clearCart(userId);

    return {
      message: 'Order placed successfully',
      orderId: newOrder._id.toString(),
    };
  }

  async getOrders(userId: string, paginationQuery?: PaginationQueryDto): Promise<PaginatedResponseDto<OrderResponseDto>> {
    const page = paginationQuery?.page ?? 1;
    const limit = paginationQuery?.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter = { userId: new Types.ObjectId(userId) };

    const [orders, totalItems] = await Promise.all([
      this.orderModel
        .find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.orderModel.countDocuments(filter).exec(),
    ]);

    const data: OrderResponseDto[] = orders.map((order) => ({
      id: order._id.toString(),
      items: order.items,
      total: order.total,
      date: order.date,
      status: order.status,
    }));

    const totalPages = Math.ceil(totalItems / limit);

    return { data, page, totalPages, totalItems };
  }

  async getOrderById(
    userId: string,
    orderId: string,
  ): Promise<OrderResponseDto> {
    if (!isValidObjectId(orderId)) throw new NotFoundException('Order not found');
    const order = await this.orderModel.findOne({
      _id: new Types.ObjectId(orderId),
      userId: new Types.ObjectId(userId),
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return {
      id: order._id.toString(),
      items: order.items,
      total: order.total,
      date: order.date,
      status: order.status,
    };
  }

  async updateStatus(userId: string, orderId: string, status: string): Promise<OrderResponseDto> {
    if (!isValidObjectId(orderId)) throw new NotFoundException('Order not found');
    const order = await this.orderModel.findOneAndUpdate(
      { _id: new Types.ObjectId(orderId), userId: new Types.ObjectId(userId) },
      { $set: { status } },
      { new: true, runValidators: true },
    ).exec();
    if (!order) throw new NotFoundException('Order not found');
    return { id: order._id.toString(), items: order.items, total: order.total, date: order.date, status: order.status };
  }

  async getInvoice(userId: string, orderId: string) {
    const order = await this.getOrderById(userId, orderId);
    return { id: order.id, orderId: order.id, invoiceNumber: order.id, items: order.items, total: order.total, date: order.date, status: order.status };
  }

  async previewOrder(previewOrderDto: PreviewOrderDto): Promise<OrderPreviewResponseDto> {
    const items = previewOrderDto.items;

    // Calculate subtotal
    let subTotal = 0;
    items.forEach((item) => {
      const itemTotal = parseFloat(item.price) * item.quantity;
      subTotal += itemTotal;
    });

    // Calculate tax and delivery
    const tax = subTotal * 0.18; // 18% tax
    const delivery = subTotal > 0 ? 50 : 0; // Flat delivery fee
    const grandTotal = subTotal + tax + delivery;

    return {
      items,
      subTotal: Math.round(subTotal * 100) / 100,
      tax: Math.round(tax * 100) / 100,
      delivery,
      grandTotal: Math.round(grandTotal * 100) / 100,
    };
  }
}
