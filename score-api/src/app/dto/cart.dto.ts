import { IsString, IsNotEmpty, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToCartDto {
  @ApiProperty({
    description: 'Product ID to add to cart',
    example: '507f1f77bcf86cd799439011',
  })
  @IsString()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({
    description: 'Quantity of product to add',
    example: 2,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class UpdateCartItemDto {
  @ApiProperty({
    description: 'Updated quantity for cart item',
    example: 3,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class ProductDetailsDto {
  @ApiProperty({
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'Product name',
    example: 'Sony DSLR Camera',
  })
  name: string;

  @ApiProperty({
    description: 'Product image URL',
    example: 'img/3.jpg',
  })
  image: string;

  @ApiProperty({
    description: 'Product price',
    example: '36000.00',
  })
  price: string;

  @ApiProperty({
    description: 'Product title',
    example: 'Sony DSLR',
  })
  title: string;

  @ApiProperty({
    description: 'Product category',
    example: 'cameras',
  })
  category: string;
}

export class CartItemResponseDto {
  @ApiProperty({
    description: 'Cart item ID',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  productId: string;

  @ApiProperty({
    description: 'Quantity in cart',
    example: 2,
  })
  quantity: number;

  @ApiProperty({
    description: 'User ID',
    example: '507f1f77bcf86cd799439011',
  })
  userId: string;

  @ApiProperty({
    description: 'Product details',
    type: ProductDetailsDto,
  })
  product: ProductDetailsDto;
}

export class CartSummaryDto {
  @ApiProperty({
    description: 'Total number of items in cart',
    example: 5,
  })
  itemsCount: number;

  @ApiProperty({
    description: 'Subtotal before tax and delivery',
    example: 50000.00,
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
    description: 'Final total amount to pay',
    example: 55200.00,
  })
  grandTotal: number;
}
