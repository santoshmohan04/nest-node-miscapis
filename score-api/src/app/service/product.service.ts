import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Product, ProductDocument } from '../schema/product.schema';
import { ProductDto, ProductsResponseDto } from '../dto/product.dto';
import { PaginationQueryDto, PaginatedResponseDto } from '../dto/pagination-query.dto';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name, 'estore') private productModel: Model<ProductDocument>,
  ) {}

  async getHomeProducts(): Promise<(Pick<ProductDto, 'name' | 'title' | 'category'> & { id: string })[]> {
    const products = await this.productModel
      .find()
      .select({ name: 1, title: 1, category: 1 })
      .lean()
      .exec();

    return products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      title: product.title,
      category: product.category,
    }));
  }

  async getAllProducts(paginationQuery?: PaginationQueryDto): Promise<PaginatedResponseDto<ProductDto>> {
    const page = paginationQuery?.page ?? 1;
    const limit = paginationQuery?.limit ?? 20;
    const skip = (page - 1) * limit;

    const [products, totalItems] = await Promise.all([
      this.productModel.find().skip(skip).limit(limit).lean().exec(),
      this.productModel.countDocuments().exec(),
    ]);

    const data: ProductDto[] = products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      image: product.image,
      price: product.price,
      title: product.title,
      category: product.category,
    }));

    const totalPages = Math.ceil(totalItems / limit);

    return { data, page, totalPages, totalItems };
  }

  async createProduct(productDto: ProductDto): Promise<ProductDto> {
    const { id, ...fields } = productDto;
    const newProduct = new this.productModel(fields);
    const saved = await newProduct.save();
    return this.getProductById(saved._id.toString());
  }

  async getProductsCategorized(): Promise<ProductsResponseDto> {
    const allProducts = await this.productModel.find().exec();

    const response: ProductsResponseDto = {
      cameras: [],
      products: [],
      shirts: [],
      smartphones: [],
      watches: [],
    };

    allProducts.forEach((product) => {
      const productDto: ProductDto = {
        id: product._id.toString(),
        name: product.name,
        image: product.image,
        price: product.price,
        title: product.title,
        category: product.category,
      };

      switch (product.category) {
        case 'cameras':
          response.cameras.push(productDto);
          break;
        case 'smartphones':
          response.smartphones.push(productDto);
          break;
        case 'watches':
          response.watches.push(productDto);
          break;
        case 'shirts':
          response.shirts.push(productDto);
          break;
        case 'products':
          response.products.push(productDto);
          break;
        default:
          response.products.push(productDto);
      }
    });

    return response;
  }

  async getProductById(id: string): Promise<ProductDto> {
    if (!isValidObjectId(id)) throw new NotFoundException('Product not found');
    const product = await this.productModel.findById(id).exec();
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      id: product._id.toString(),
      name: product.name,
      image: product.image,
      price: product.price,
      title: product.title,
      category: product.category,
    };
  }

  async updateProduct(id: string, dto: ProductDto): Promise<ProductDto> {
    if (!isValidObjectId(id)) throw new NotFoundException('Product not found');
    const { id: ignored, ...fields } = dto;
    const product = await this.productModel.findByIdAndUpdate(id, { $set: fields }, { new: true, runValidators: true }).exec();
    if (!product) throw new NotFoundException('Product not found');
    return this.getProductById(id);
  }

  async deleteProduct(id: string): Promise<void> {
    if (!isValidObjectId(id)) throw new NotFoundException('Product not found');
    const result = await this.productModel.deleteOne({ _id: id }).exec();
    if (!result.deletedCount) throw new NotFoundException('Product not found');
  }

  async getProductsByCategory(category: string): Promise<ProductDto[]> {
    const products = await this.productModel.find({ category }).exec();
    return products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      image: product.image,
      price: product.price,
      title: product.title,
      category: product.category,
    }));
  }

  async searchProducts(query: string): Promise<ProductDto[]> {
    const products = await this.productModel
      .find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { title: { $regex: query, $options: 'i' } },
          { category: { $regex: query, $options: 'i' } },
        ],
      })
      .exec();
    return products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      image: product.image,
      price: product.price,
      title: product.title,
      category: product.category,
    }));
  }

  async seedProducts(products: ProductDto[]): Promise<void> {
    await this.productModel.deleteMany({});
    await this.productModel.insertMany(products);
  }
}
