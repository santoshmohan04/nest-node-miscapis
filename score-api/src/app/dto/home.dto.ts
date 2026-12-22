import { ApiProperty } from '@nestjs/swagger';

export class HomeFeaturedProductDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  id: string;

  @ApiProperty({ example: 'Wireless Headphones', required: false })
  name?: string;

  @ApiProperty({ example: 'Wireless Headphones', required: false })
  title?: string;
}

export class HomeCategoryDto {
  @ApiProperty({ example: 'electronics' })
  id: string;

  @ApiProperty({ example: 'electronics' })
  name: string;
}

export class HomeBannerDto {
  @ApiProperty({ example: 'banner-1' })
  id: string;

  @ApiProperty({ example: 'https://example.com/banner1.jpg' })
  url: string;
}

export class HomeResponseDto {
  @ApiProperty({ type: [HomeFeaturedProductDto] })
  featuredProducts: HomeFeaturedProductDto[];

  @ApiProperty({ type: [HomeCategoryDto] })
  popularCategories: HomeCategoryDto[];

  @ApiProperty({ type: [HomeBannerDto] })
  bannerImages: HomeBannerDto[];
}
