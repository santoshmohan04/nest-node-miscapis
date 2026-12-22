import { CanActivate, ExecutionContext, INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import axios from 'axios';
import { Types } from 'mongoose';
import { AddressInfo } from 'net';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { Goal } from '../schema/goal.schema';
import { FinishedExercise } from '../schema/exercise.schema';
import { GoalsService } from '../service/goals.service';
import { GoalsController } from './goals.controller';

class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.headers.authorization) throw new UnauthorizedException();
    request.user = { userId: request.headers.authorization.replace('Bearer ', '') };
    return true;
  }
}

type Row = { _id: string; userId: Types.ObjectId; [key: string]: unknown };

describe('Goals API', () => {
  let app: INestApplication;
  let base: string;
  let sequence = 0;
  const alice = '507f1f77bcf86cd799439011';
  const bob = '507f1f77bcf86cd799439012';
  const rows = new Map<string, Row>();
  const exercises = jest.fn().mockResolvedValue([]);

  function matches(row: Row, filter: Record<string, unknown>): boolean {
    return Object.entries(filter).every(([key, value]) => {
      if (key === '$or') return (value as Record<string, unknown>[]).some((item) => matches(row, item));
      if (key === '$and') return (value as Record<string, unknown>[]).every((item) => matches(row, item));
      if (key === 'userId') return row.userId.toString() === (value as Types.ObjectId).toString();
      if (key === '_id') return row._id === value;
      if (value && typeof value === 'object' && !(value instanceof Date)) {
        const condition = value as Record<string, unknown>;
        if ('$exists' in condition) return (row[key] !== undefined) === condition.$exists;
        if ('$ne' in condition) return row[key] !== condition.$ne;
        if ('$lte' in condition) return row[key] instanceof Date && row[key] <= (condition.$lte as Date);
        if ('$gte' in condition) return row[key] instanceof Date && row[key] >= (condition.$gte as Date);
      }
      if (value === null) return row[key] == null;
      if (value instanceof Date) {
        const actual = row[key];
        return actual instanceof Date && actual.getTime() === value.getTime();
      }
      return row[key] === value;
    });
  }

  function query(filter: Record<string, unknown>) {
    let skip = 0;
    let limit = Infinity;
    let sort: Record<string, number> = {};
    return {
      sort(value: Record<string, number>) { sort = value; return this; },
      skip(value: number) { skip = value; return this; },
      limit(value: number) { limit = value; return this; },
      exec: async () => [...rows.values()].filter((row) => matches(row, filter)).sort((left, right) => {
        for (const [key, direction] of Object.entries(sort)) {
          if (left[key] < right[key]) return -direction;
          if (left[key] > right[key]) return direction;
        }
        return 0;
      }).slice(skip, skip + limit),
    };
  }

  function build(data: Record<string, unknown>): Row {
    const row: Row = {
      _id: new Types.ObjectId((++sequence).toString(16).padStart(24, '0')).toString(),
      userId: new Types.ObjectId(alice),
      createdAt: new Date(), updatedAt: new Date(), ...data,
    };
    row.save = async () => {
      row.updatedAt = new Date();
      rows.set(row._id, row);
      return row;
    };
    row.deleteOne = async () => { rows.delete(row._id); };
    return row;
  }

  const model = Object.assign(
    function (data: Record<string, unknown>) { return build(data); },
    {
      find: jest.fn((filter) => query(filter)),
      findOne: jest.fn((filter) => ({ exec: async () => [...rows.values()].find((row) => matches(row, filter)) || null })),
      findOneAndUpdate: jest.fn((filter, update) => ({ exec: async () => {
        const existing = [...rows.values()].find((row) => matches(row, filter));
        const row = existing || build({});
        Object.assign(row, update.$set);
        rows.set(row._id, row);
        return row;
      } })),
      countDocuments: jest.fn((filter) => ({ exec: async () => [...rows.values()].filter((row) => matches(row, filter)).length })),
    },
  );

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [GoalsController],
      providers: [
        GoalsService,
        { provide: getModelToken(Goal.name), useValue: model },
        { provide: getModelToken(FinishedExercise.name), useValue: { find: jest.fn(() => ({ exec: exercises })) } },
      ],
    }).overrideGuard(JwtAuthGuard).useClass(TestAuthGuard).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.useLogger(false);
    await app.listen(0, '127.0.0.1');
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api/goals`;
  });

  beforeEach(() => {
    rows.clear();
    sequence = 0;
    exercises.mockReset().mockResolvedValue([]);
  });

  afterAll(async () => { await app.close(); });

  function call(method: 'get' | 'post' | 'put' | 'patch' | 'delete', path = '', data?: unknown, user = alice) {
    return axios.request({ method, url: `${base}${path}`, data, validateStatus: () => true, headers: user ? { Authorization: `Bearer ${user}` } : {} });
  }

  function date(offset: number) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toISOString();
  }

  it('returns an empty array with 200 and requires authentication', async () => {
    expect((await call('get', '/current')).data).toEqual([]);
    expect((await call('get', '/current')).status).toBe(200);
    expect((await call('get', '/current', undefined, '')).status).toBe(401);
    expect((await call('get')).data).toMatchObject({ content: [], totalElements: 0, totalPages: 0, first: true, last: true, empty: true });
  });

  it('creates, lists, updates and deletes a goal using the frontend shape', async () => {
    const created = await call('post', '', {
      type: 'workout_frequency', title: '4 Workouts This Week', description: 'Optional',
      targetValue: 4, currentValue: 2, unit: 'workouts', startDate: date(-1), targetDate: date(1),
    });
    expect(created.status).toBe(201);
    expect(created.data).toMatchObject({
      id: expect.any(String), type: 'workout_frequency', title: '4 Workouts This Week', description: 'Optional',
      targetValue: 4, currentValue: 2, unit: 'workouts', status: 'active', createdAt: expect.any(String),
    });
    const id = created.data.id;
    expect((await call('get', `/${id}`)).data).toEqual(created.data);
    expect((await call('get', '/current')).data).toEqual([created.data]);
    expect((await call('get', '?page=0&size=1')).data).toMatchObject({ content: [created.data], totalElements: 1, totalPages: 1, number: 0, size: 1, first: true, last: true });
    expect((await call('put', `/${id}`, { title: 'Updated' })).data).toMatchObject({ title: 'Updated', targetValue: 4 });
    expect((await call('patch', `/${id}/progress`, { currentValue: 3 })).data.currentValue).toBe(3);
    expect((await call('patch', `/${id}/progress`, { currentValue: -1 })).status).toBe(400);
    expect((await call('delete', `/${id}`)).status).toBe(200);
    expect((await call('get', `/${id}`)).status).toBe(404);
  });

  it('excludes inactive and out-of-range goals and isolates users', async () => {
    await call('post', '', { title: 'Current' });
    await call('post', '', { title: 'Completed', status: 'completed' });
    await call('post', '', { title: 'Abandoned', status: 'abandoned' });
    await call('post', '', { title: 'Future', startDate: date(2), targetDate: date(3) });
    const own = (await call('get', '/current')).data;
    expect(own).toHaveLength(1);
    expect(own[0].title).toBe('Current');
    expect((await call('get', '/current', undefined, bob)).data).toEqual([]);
    expect((await call('get', `/${own[0].id}`, undefined, bob)).status).toBe(404);
    expect((await call('put', `/${own[0].id}`, { title: 'Other' }, bob)).status).toBe(404);
    expect((await call('patch', `/${own[0].id}/progress`, { currentValue: 5 }, bob)).status).toBe(404);
    expect((await call('delete', `/${own[0].id}`, undefined, bob)).status).toBe(404);
    expect((await call('get', '?status=completed')).data.totalElements).toBe(1);
    expect((await call('get', '?type=custom')).data.totalElements).toBe(4);
    expect((await call('get', '?page=1&size=2')).data).toMatchObject({ number: 1, size: 2, totalElements: 4, numberOfElements: 2, first: false, last: true });
  });

  it('preserves the legacy weekly goal and maps it to the current-goals array', async () => {
    exercises.mockResolvedValue([{ calories: 100, duration: 20 }, { calories: 50, duration: 10 }]);
    const first = await call('post', '', { targetSessions: 4, targetCalories: 200, targetMinutes: 60 });
    expect(first.status).toBe(201);
    expect(first.data).toMatchObject({ targetSessions: 4, targetCalories: 200, targetMinutes: 60, progress: { sessions: 2, calories: 150, minutes: 30 }, type: 'workout_frequency', targetValue: 4, currentValue: 2, status: 'active' });
    expect((await call('get', '/current')).data).toEqual([first.data]);
    const updated = await call('post', '', { targetSessions: 5 });
    expect(updated.data.id).toBe(first.data.id);
    expect((await call('get')).data.totalElements).toBe(1);
    expect((await call('put', `/${first.data.id}`, { title: 'Renamed' })).data).toMatchObject({ title: 'Renamed', currentValue: 2, type: 'workout_frequency' });
  });

  it('validates goal fields and sorting', async () => {
    expect((await call('post', '', { type: 'bad' })).status).toBe(400);
    expect((await call('post', '', { startDate: 'bad' })).status).toBe(400);
    expect((await call('get', '?sort=invalid')).status).toBe(400);
    expect((await call('get', '?sort=createdAt,desc')).status).toBe(200);
    expect((await call('get', '/not-a-goal')).status).toBe(404);
  });
});
