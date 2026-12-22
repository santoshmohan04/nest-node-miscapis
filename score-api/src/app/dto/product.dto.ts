import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ProductDto {
  @ApiProperty({
    description: 'Product ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011',
    required: false,
  })
  @IsOptional()
  @IsString()
  id?: string; // MongoDB _id

  @ApiProperty({
    description: 'Product name',
    example: 'Sony DSLR Camera',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Product image URL or path',
    example: 'img/sony-dslr.jpg',
  })
  @IsString()
  @IsNotEmpty()
  image: string;

  @ApiProperty({
    description: 'Product price as string',
    example: '35999.99',
  })
  @IsString()
  @IsNotEmpty()
  price: string;

  @ApiProperty({
    description: 'Product title/display name',
    example: 'Sony Alpha DSLR',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Product category',
    example: 'cameras',
    enum: ['cameras', 'smartphones', 'watches', 'shirts', 'products'],
  })
  @IsString()
  @IsNotEmpty()
  category: string;
}

export class UpdateProductDto extends ProductDto {}

export class ProductsResponseDto {
  @ApiProperty({
    description: 'List of camera products',
    type: [ProductDto],
  })
  cameras: ProductDto[];

  @ApiProperty({
    description: 'List of general products',
    type: [ProductDto],
  })
  products: ProductDto[];

  @ApiProperty({
    description: 'List of shirt products',
    type: [ProductDto],
  })
  shirts: ProductDto[];

  @ApiProperty({
    description: 'List of smartphone products',
    type: [ProductDto],
  })
  smartphones: ProductDto[];

  @ApiProperty({
    description: 'List of watch products',
    type: [ProductDto],
  })
  watches: ProductDto[];
}
