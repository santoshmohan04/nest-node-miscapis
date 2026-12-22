import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { OrderService } from '../service/order.service';
import { CreateOrderDto, OrderResponseDto, PreviewOrderDto, OrderPreviewResponseDto, UpdateOrderStatusDto } from '../dto/order.dto';
import { PaginationQueryDto, PaginatedResponseDto } from '../dto/pagination-query.dto';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @ApiOperation({ summary: 'Create a new order' })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({
    status: 201,
    description: 'Order created successfully',
    example: {
      message: 'Order created',
      orderId: '507f1f77bcf86cd799439011',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createOrder(
    @Request() req,
    @Body() createOrderDto: CreateOrderDto,
  ): Promise<{ message: string; orderId: string }> {
    return this.orderService.createOrder(req.user.userId, createOrderDto);
  }

  @ApiOperation({ summary: 'Preview order with calculated totals' })
  @ApiBody({ type: PreviewOrderDto })
  @ApiResponse({
    status: 200,
    description: 'Order preview with totals',
    type: OrderPreviewResponseDto,
    example: {
      items: [
        {
          productId: '507f1f77bcf86cd799439011',
          quantity: 2,
          price: '35999.00',
          name: 'Sony DSLR Camera',
          image: 'img/3.jpg',
        },
      ],
      subTotal: 71998.00,
      tax: 5000.00,
      delivery: 200.00,
      grandTotal: 77198.00,
    },
  })
  @Post('preview')
  @HttpCode(HttpStatus.OK)
  async previewOrder(
    @Body() previewOrderDto: PreviewOrderDto,
  ): Promise<OrderPreviewResponseDto> {
    return this.orderService.previewOrder(previewOrderDto);
  }

  @ApiOperation({ summary: 'Get user orders with pagination' })
  @ApiResponse({
    status: 200,
    description: 'List of user orders',
    schema: {
      example: {
        data: [
          {
            id: '507f1f77bcf86cd799439011',
            items: [],
            total: 77198.00,
            date: '2024-01-15T10:30:00Z',
            status: 'pending',
          },
        ],
        page: 1,
        totalPages: 5,
        totalItems: 10,
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get()
  @HttpCode(HttpStatus.OK)
  async getOrders(
    @Request() req,
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<OrderResponseDto>> {
    return this.orderService.getOrders(req.user.userId, paginationQuery);
  }

  @ApiOperation({ summary: 'Get order details by ID' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order details',
    type: OrderResponseDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      items: [],
      total: 77198.00,
      date: '2024-01-15T10:30:00Z',
      status: 'pending',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getOrderById(
    @Request() req,
    @Param('id') id: string,
  ): Promise<OrderResponseDto> {
    return this.orderService.getOrderById(req.user.userId, id);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update the status of an order' })
  @ApiBody({ type: UpdateOrderStatusDto })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  updateStatus(@Request() req, @Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orderService.updateStatus(req.user.userId, id, dto.status);
  }

  @Get(':orderId/invoice')
  @ApiOperation({ summary: 'Get an invoice for an order' })
  getInvoice(@Request() req, @Param('orderId') orderId: string) {
    return this.orderService.getInvoice(req.user.userId, orderId);
  }
}

@ApiTags('Invoices')
@ApiBearerAuth()
@Controller('invoices')
@UseGuards(JwtAuthGuard)
export class InvoicesController {
  constructor(private readonly orderService: OrderService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get an invoice by order ID' })
  getInvoice(@Request() req, @Param('id') id: string) {
    return this.orderService.getInvoice(req.user.userId, id);
  }
}
