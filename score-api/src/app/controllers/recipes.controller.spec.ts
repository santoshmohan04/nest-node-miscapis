import { CanActivate, ExecutionContext, INestApplication, ValidationPipe } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import axios from 'axios';
import { model } from 'mongoose';
import { AddressInfo } from 'net';
import { OptionalJwtAuthGuard } from '../guards/optional-jwt-auth.guard';
import { Recipe, RecipeSchema } from '../schema/recipe.schema';
import { RatingsService } from '../service/ratings.service';
import { RecipesService } from '../service/recipes.service';
import { RecipesController } from './recipes.controller';

class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (request.headers.authorization) request.user = { userId: request.headers.authorization.replace('Bearer ', '') };
    return true;
  }
}

describe('Recipes API', () => {
  let app: INestApplication;
  let base: string;
  const recipeModel = model('RecipesApiTest', RecipeSchema);
  const rows = new Map<string, Record<string, unknown>>();

  beforeAll(async () => {
    Object.assign(recipeModel.prototype, {
      save: jest.fn().mockImplementation(async function (this: Recipe & { validate: () => Promise<void>; toObject: () => Record<string, unknown>; _id: { toString: () => string } }) {
        await this.validate();
        const now = new Date();
        const row = { ...this.toObject(), createdAt: this.createdAt || now, updatedAt: now };
        rows.set(this._id.toString(), row);
        return this;
      }),
    });
    Object.assign(recipeModel, {
      findById: jest.fn((id: string) => ({
        lean: () => ({ exec: async () => rows.get(id) || null }),
        exec: async () => rows.get(id) ? recipeModel.hydrate(rows.get(id)) : null,
      })),
      findByIdAndUpdate: jest.fn((id: string, update: Record<string, unknown>) => ({
        exec: async () => {
          const row = rows.get(id);
          if (!row) return null;
          Object.assign(row, update);
          return recipeModel.hydrate(row);
        },
      })),
    });
    const module = await Test.createTestingModule({
      controllers: [RecipesController],
      providers: [
        RecipesService,
        { provide: getModelToken(Recipe.name, 'recipes'), useValue: recipeModel },
        { provide: RatingsService, useValue: { getAverageRating: jest.fn().mockResolvedValue({ averageRating: 0, totalRatings: 0 }) } },
      ],
    }).overrideGuard(OptionalJwtAuthGuard).useClass(TestAuthGuard).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: true } }));
    await app.listen(0, '127.0.0.1');
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api/recipes`;
  });

  beforeEach(() => { rows.clear(); });
  afterAll(async () => { await app.close(); });

  function call(method: 'get' | 'post' | 'put' | 'patch', path = '', data?: unknown, user?: string) {
    return axios.request({ method, url: `${base}${path}`, data, validateStatus: () => true, headers: user ? { Authorization: `Bearer ${user}` } : {} });
  }

  it('accepts the exact minimal request and returns its string ingredients and an ID', async () => {
    const response = await call('post', '', { title: 'Idli', description: 'Breakfast', ingredients: ['Rice', 'sambar', 'chetney'] });
    expect(response.status).toBe(201);
    expect(response.data).toMatchObject({ id: expect.any(String), _id: expect.any(String), title: 'Idli', description: 'Breakfast', ingredients: ['Rice', 'sambar', 'chetney'], instructions: [], difficulty: 'easy' });
    expect(response.data.cookingTime).toBeUndefined();
    expect(response.data.servings).toBeUndefined();
    expect(response.data.category).toBeUndefined();
    expect(response.data.authorId).toBeUndefined();
    expect((await call('get', `/${response.data.id}`)).data).toMatchObject({ id: response.data.id, ingredients: ['Rice', 'sambar', 'chetney'] });
  });

  it('preserves structured ingredients and instructions and explicit author IDs', async () => {
    const ingredients = [{ name: 'Rice', quantity: 2, unit: 'cups' }];
    const response = await call('post', '', {
      title: 'Idli', description: 'Breakfast', ingredients, instructions: ['Steam'], cookingTime: 30,
      servings: 4, difficulty: 'medium', category: 'Breakfast', authorId: 'explicit',
    });
    expect({ status: response.status, message: response.data.message }).toEqual({ status: 201, message: undefined });
    expect(response.data).toMatchObject({ ingredients, instructions: ['Steam'], cookingTime: 30, servings: 4, difficulty: 'medium', category: 'Breakfast', authorId: 'explicit' });
  });

  it('supports empty ingredients and the same payload for updates and patches', async () => {
    const response = await call('post', '', { title: 'Idli', description: '', ingredients: [] }, 'user-1');
    expect(response.status).toBe(201);
    expect(response.data.authorId).toBe('user-1');
    expect(response.data.description).toBe('');
    const id = response.data.id;
    expect((await call('put', `/${id}`, { title: 'Updated', ingredients: ['Rice'], instructions: 'Steam' })).data).toMatchObject({ title: 'Updated', ingredients: ['Rice'], instructions: 'Steam' });
    expect((await call('patch', `/${id}`, { ingredients: [] })).data.ingredients).toEqual([]);
  });

  it('still rejects invalid values and ingredient objects', async () => {
    expect((await call('post', '', { title: 'Idli', ingredients: [''] })).status).toBe(400);
    expect((await call('post', '', { title: 'Idli', ingredients: [{ name: 'Rice' }] })).status).toBe(400);
    expect((await call('post', '', { title: 'Idli', cookingTime: 0 })).status).toBe(400);
    expect((await call('post', '', { title: 'Idli', instructions: [42] })).status).toBe(400);
    expect((await call('post', '', { title: '' })).status).toBe(400);
  });

  it('allows anonymous requests through the optional auth guard', () => {
    const context = new ExecutionContextHost([{ headers: {} }]);
    expect(new OptionalJwtAuthGuard().canActivate(context)).toBe(true);
  });
});
