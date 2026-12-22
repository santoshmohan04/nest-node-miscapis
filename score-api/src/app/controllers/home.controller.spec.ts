import { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { request } from 'http';
import { AddressInfo } from 'net';
import { Product } from '../schema/product.schema';
import { ProductService } from '../service/product.service';
import { HomeService } from '../service/home.service';
import { HomeController } from './home.controller';

describe('HomeController', () => {
  let app: INestApplication;
  const exec = jest.fn();
  const lean = jest.fn(() => ({ exec }));
  const select = jest.fn(() => ({ lean }));
  const find = jest.fn(() => ({ select }));

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [HomeController],
      providers: [
        HomeService,
        ProductService,
        { provide: getModelToken(Product.name, 'estore'), useValue: { find } },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useLogger(false);
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  function getHome(): Promise<{ status: number; body: unknown }> {
    const address = app.getHttpServer().address() as AddressInfo;

    return new Promise((resolve, reject) => {
      const req = request({
        hostname: '127.0.0.1',
        port: address.port,
        path: '/api/home',
      }, (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        });
        res.on('error', reject);
      });
      req.on('error', reject);
      req.end();
    });
  }

  it('returns empty arrays when there are no products', async () => {
    exec.mockResolvedValueOnce([]);

    await expect(getHome()).resolves.toEqual({
      status: 200,
      body: { featuredProducts: [], popularCategories: [], bannerImages: [] },
    });
    expect(find).toHaveBeenCalledWith();
    expect(select).toHaveBeenCalledWith({ name: 1, title: 1, category: 1 });
  });

  it('returns catalog products and distinct categories in their original order', async () => {
    exec.mockResolvedValueOnce([
      { _id: 'first', name: 'Headphones', title: 'Wireless Headphones', category: 'electronics' },
      { _id: 'second', title: 'Camera', category: 'electronics' },
      { _id: 'third', name: 'Shirt', category: 'shirts' },
      { _id: 'fourth', name: 'Other', category: ' ' },
    ]);

    await expect(getHome()).resolves.toEqual({
      status: 200,
      body: {
        featuredProducts: [
          { id: 'first', name: 'Headphones', title: 'Wireless Headphones' },
          { id: 'second', title: 'Camera' },
          { id: 'third', name: 'Shirt' },
          { id: 'fourth', name: 'Other' },
        ],
        popularCategories: [
          { id: 'electronics', name: 'electronics' },
          { id: 'shirts', name: 'shirts' },
        ],
        bannerImages: [],
      },
    });
  });

  it('does not turn catalog failures into an empty successful response', async () => {
    exec.mockRejectedValueOnce(new Error('Catalog unavailable'));

    await expect(getHome()).resolves.toEqual({
      status: 500,
      body: { statusCode: 500, message: 'Internal server error' },
    });
  });
});
