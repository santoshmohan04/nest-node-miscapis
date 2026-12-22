import { IsArray, IsIn, IsNotEmpty, IsNumber, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: ORDER_STATUSES })
  @IsString()
  @IsIn(ORDER_STATUSES)
  status: string;
}

export class OrderItemDto {
  @ApiProperty({
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({
    description: 'Quantity of product',
    example: 2,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiProperty({
    description: 'Price at time of order',
    example: '35999.00',
  })
  @IsString()
  @IsNotEmpty()
  price: string;

  @ApiProperty({
    description: 'Product name',
    example: 'Sony DSLR Camera',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Product image URL',
    example: 'img/3.jpg',
  })
  @IsString()
  @IsNotEmpty()
  image: string;
}

export class CreateOrderDto {
  @ApiProperty({
    description: 'Array of items in order',
    type: [OrderItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiProperty({
    description: 'Total order amount',
    example: 71998.00,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  total: number;
}

export class OrderResponseDto {
  @ApiProperty({
    description: 'Order ID',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'Order items',
    type: [OrderItemDto],
  })
  items: OrderItemDto[];

  @ApiProperty({
    description: 'Total order amount',
    example: 71998.00,
  })
  total: number;

  @ApiProperty({
    description: 'Order date',
    example: '2024-01-15T10:30:00Z',
  })
  date: Date;

  @ApiProperty({
    description: 'Order status',
    example: 'pending',
    enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
  })
  status: string;
}

export class PreviewOrderDto {
  @ApiProperty({
    description: 'Array of items to preview',
    type: [OrderItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

export class OrderPreviewResponseDto {
  @ApiProperty({
    description: 'Order items in preview',
    type: [OrderItemDto],
  })
  items: OrderItemDto[];

  @ApiProperty({
    description: 'Subtotal before tax and delivery',
    example: 71998.00,
  })
  subTotal: number;

  @ApiProperty({
    description: 'Tax amount',
    example: 5000.00,
  })
  tax: number;

  @ApiProperty({
    description: 'Delivery charges',
    example: 200.00,
  })
  delivery: number;

  @ApiProperty({
    description: 'Final total amount',
    example: 77198.00,
  })
  grandTotal: number;
}
