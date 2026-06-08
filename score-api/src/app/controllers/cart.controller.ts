import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CartService } from '../service/cart.service';
import { AddToCartDto, CartItemResponseDto, UpdateCartItemDto, CartSummaryDto } from '../dto/cart.dto';

@ApiTags('Cart')
@ApiBearerAuth()
@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @ApiOperation({ summary: 'Get all items in cart' })
  @ApiResponse({
    status: 200,
    description: 'List of cart items',
    schema: {
      example: [
        {
          id: '507f1f77bcf86cd799439011',
          productId: '696bba3c91b5c3c6d4ae560c',
          quantity: 2,
          userId: '696b77b84e59b364a1fb2426',
          product: {
            id: '696bba3c91b5c3c6d4ae560c',
            name: 'Sony DSLR',
            image: 'img/3.jpg',
            price: '36000.00',
            title: 'Sony DSLR',
            category: 'cameras',
          },
        },
      ],
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get()
  @HttpCode(HttpStatus.OK)
  async getCart(@Request() req): Promise<CartItemResponseDto[]> {
    return this.cartService.getCartItems(req.user.userId);
  }

  @ApiOperation({ summary: 'Get cart summary with totals' })
  @ApiResponse({
    status: 200,
    description: 'Cart summary including subtotal, tax, delivery, and grand total',
    type: CartSummaryDto,
    example: {
      itemsCount: 2,
      subTotal: 72000,
      tax: 5000,
      delivery: 200,
      grandTotal: 77200,
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get('summary')
  @HttpCode(HttpStatus.OK)
  async getCartSummary(@Request() req): Promise<CartSummaryDto> {
    return this.cartService.getCartSummary(req.user.userId);
  }

  @ApiOperation({ summary: 'Add product to cart' })
  @ApiBody({ type: AddToCartDto })
  @ApiResponse({
    status: 201,
    description: 'Product added to cart successfully',
    example: {
      message: 'Product added to cart',
      cartItemId: '507f1f77bcf86cd799439011',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async addToCart(
    @Request() req,
    @Body() addToCartDto: AddToCartDto,
  ): Promise<{ message: string; cartItemId: string }> {
    return this.cartService.addToCart(req.user.userId, addToCartDto);
  }

  @ApiOperation({ summary: 'Update quantity of cart item' })
  @ApiParam({ name: 'id', description: 'Cart item ID' })
  @ApiBody({ type: UpdateCartItemDto })
  @ApiResponse({
    status: 200,
    description: 'Cart item updated successfully',
    example: { message: 'Cart item updated' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateCartItem(
    @Request() req,
    @Param('id') id: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ): Promise<{ message: string }> {
    return this.cartService.updateCartItem(req.user.userId, id, updateCartItemDto);
  }

  @ApiOperation({ summary: 'Remove item from cart' })
  @ApiParam({ name: 'id', description: 'Cart item ID to remove' })
  @ApiResponse({
    status: 200,
    description: 'Cart item removed successfully',
    example: { message: 'Cart item removed' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async removeCartItem(
    @Request() req,
    @Param('id') id: string,
  ): Promise<{ message: string }> {
    return this.cartService.removeCartItem(req.user.userId, id);
  }

  @ApiOperation({ summary: 'Clear all items from cart' })
  @ApiResponse({
    status: 200,
    description: 'Cart cleared successfully',
    example: { message: 'Cart cleared' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete()
  @HttpCode(HttpStatus.OK)
  async clearCart(@Request() req): Promise<{ message: string }> {
    return this.cartService.clearCart(req.user.userId);
  }
}
