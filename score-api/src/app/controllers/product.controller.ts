import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ProductService } from '../service/product.service';
import { ProductDto, ProductsResponseDto, UpdateProductDto } from '../dto/product.dto';
import { PaginationQueryDto, PaginatedResponseDto } from '../dto/pagination-query.dto';

@ApiTags('Products')
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @ApiOperation({ summary: 'Get all products with pagination' })
  @ApiQuery({ name: 'page', required: false, example: 1, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, example: 20, description: 'Items per page' })
  @ApiResponse({
    status: 200,
    description: 'List of products with pagination',
    schema: {
      example: {
        data: [
          {
            id: '507f1f77bcf86cd799439011',
            name: 'Sony DSLR Camera',
            image: 'img/3.jpg',
            price: '36000.00',
            title: 'Sony DSLR',
            category: 'cameras',
          },
        ],
        page: 1,
        totalPages: 5,
        totalItems: 100,
      },
    },
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async getAllProducts(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<ProductDto>> {
    return this.productService.getAllProducts(paginationQuery);
  }

  @ApiOperation({ summary: 'Get all products grouped by category' })
  @ApiResponse({
    status: 200,
    description: 'Products grouped by category',
    type: ProductsResponseDto,
    example: {
      cameras: [
        {
          id: '507f1f77bcf86cd799439011',
          name: 'Sony DSLR Camera',
          image: 'img/3.jpg',
          price: '36000.00',
          title: 'Sony DSLR',
          category: 'cameras',
        },
      ],
      smartphones: [],
      watches: [],
      shirts: [],
      products: [],
    },
  })
  @Get('categorized')
  @HttpCode(HttpStatus.OK)
  async getProductsCategorized(): Promise<ProductsResponseDto> {
    return this.productService.getProductsCategorized();
  }

  @ApiOperation({ summary: 'Search products by query string' })
  @ApiQuery({ name: 'q', description: 'Search query (product name)' })
  @ApiResponse({
    status: 200,
    description: 'Array of matching products',
    schema: {
      example: [
        {
          id: '507f1f77bcf86cd799439011',
          name: 'Sony DSLR Camera',
          image: 'img/3.jpg',
          price: '36000.00',
          title: 'Sony DSLR',
          category: 'cameras',
        },
      ],
    },
  })
  @Get('search')
  @HttpCode(HttpStatus.OK)
  async searchProducts(@Query('q') query: string): Promise<ProductDto[]> {
    if (!query) {
      return [];
    }
    return this.productService.searchProducts(query);
  }

  @ApiOperation({ summary: 'Get products by category' })
  @ApiParam({ name: 'category', description: 'Product category (cameras, smartphones, watches, shirts, etc.)' })
  @ApiResponse({
    status: 200,
    description: 'Array of products in the category',
    schema: {
      example: [
        {
          id: '507f1f77bcf86cd799439011',
          name: 'Sony DSLR Camera',
          image: 'img/3.jpg',
          price: '36000.00',
          title: 'Sony DSLR',
          category: 'cameras',
        },
      ],
    },
  })
  @Get('category/:category')
  @HttpCode(HttpStatus.OK)
  async getProductsByCategory(@Param('category') category: string): Promise<ProductDto[]> {
    return this.productService.getProductsByCategory(category);
  }

  @ApiOperation({ summary: 'Get product details by ID' })
  @ApiParam({ name: 'id', description: 'Product ID (MongoDB ObjectId)' })
  @ApiResponse({
    status: 200,
    description: 'Product details',
    type: ProductDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      name: 'Sony DSLR Camera',
      image: 'img/3.jpg',
      price: '36000.00',
      title: 'Sony DSLR',
      category: 'cameras',
    },
  })
  @ApiResponse({ status: 404, description: 'Product not found' })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getProductById(@Param('id') id: string): Promise<ProductDto> {
    return this.productService.getProductById(id);
  }

  @ApiOperation({ summary: 'Create a new product' })
  @ApiBody({ type: ProductDto })
  @ApiResponse({
    status: 201,
    description: 'Product created successfully',
    type: ProductDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      name: 'Sony DSLR Camera',
      image: 'img/3.jpg',
      price: '36000.00',
      title: 'Sony DSLR',
      category: 'cameras',
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createProduct(@Body() productDto: ProductDto): Promise<ProductDto> {
    return this.productService.createProduct(productDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a product' })
  @ApiBody({ type: UpdateProductDto })
  @ApiResponse({ status: 200, type: ProductDto })
  @ApiResponse({ status: 404, description: 'Product not found' })
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productService.updateProduct(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a product' })
  @ApiResponse({ status: 200, description: 'Product deleted' })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async deleteProduct(@Param('id') id: string) {
    await this.productService.deleteProduct(id);
    return { message: 'Product deleted successfully' };
  }
}
