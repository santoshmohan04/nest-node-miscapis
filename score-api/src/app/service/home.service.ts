import { Injectable } from '@nestjs/common';
import { HomeCategoryDto, HomeResponseDto } from '../dto/home.dto';
import { ProductService } from './product.service';

@Injectable()
export class HomeService {
  constructor(private readonly productService: ProductService) {}

  async getHome(): Promise<HomeResponseDto> {
    const products = await this.productService.getHomeProducts();
    const categories = new Map<string, HomeCategoryDto>();

    for (const product of products) {
      const category = product.category?.trim();
      if (category && !categories.has(category)) {
        categories.set(category, { id: category, name: category });
      }
    }

    return {
      featuredProducts: products.map(({ id, name, title }) => ({
        id,
        name,
        title,
      })),
      popularCategories: [...categories.values()],
      bannerImages: [],
    };
  }
}
