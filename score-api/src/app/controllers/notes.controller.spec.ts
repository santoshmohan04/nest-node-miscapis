import {
  CanActivate, ExecutionContext, INestApplication, UnauthorizedException, ValidationPipe,
} from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import axios from 'axios';
import { Model, model } from 'mongoose';
import { AddressInfo } from 'net';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { Note, NoteSchema } from '../schema/note.schema';
import { NoteFolder, NoteFolderSchema } from '../schema/note-folder.schema';
import { NotesService } from '../service/notes.service';
import { FoldersController } from './folders.controller';
import { NotesController } from './notes.controller';

class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.headers.authorization) throw new UnauthorizedException();
    request.user = { userId: request.headers.authorization.replace('Bearer ', '') };
    return true;
  }
}

type StoredRow = { _id: string; userId: string; [key: string]: unknown };
type Update = { $set?: Record<string, unknown>; $unset?: Record<string, unknown> };

function mockCollection<T extends { _id: string; userId: string }>(mongoModel: Model<T>) {
  const storage = new Map<string, StoredRow>();
  const matches = (row: StoredRow, filter: Record<string, unknown>) =>
    Object.entries(filter).every(([key, value]) => row[key] === value);

  const insertOne = jest.fn().mockImplementation(async (row: StoredRow) => {
    if (storage.has(row._id)) throw Object.assign(new Error('duplicate'), { code: 11000 });
    storage.set(row._id, structuredClone(row));
    return { acknowledged: true, insertedId: row._id };
  });
  const findOne = jest.fn().mockImplementation(async (filter: Record<string, string>) => {
    const row = storage.get(filter._id);
    return row && matches(row, filter) ? structuredClone(row) : null;
  });
  const find = jest.fn().mockImplementation((filter: Record<string, unknown>, options: { sort?: Record<string, number> }) => ({
    toArray: async () => {
      const rows = [...storage.values()].filter((row) => matches(row, filter));
      if (options?.sort) {
        rows.sort((left, right) => {
          for (const [key, direction] of Object.entries(options.sort)) {
            if (left[key] < right[key]) return -direction;
            if (left[key] > right[key]) return direction;
          }
          return 0;
        });
      }
      return rows.map((row) => structuredClone(row));
    },
  }));
  const updateOne = jest.fn().mockImplementation(async (filter: Record<string, string>, update: Update) => {
    const row = storage.get(filter._id);
    if (!row || !matches(row, filter)) return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 0, upsertedId: null };
    if (update.$set) Object.assign(row, structuredClone(update.$set));
    if (update.$unset) for (const key of Object.keys(update.$unset)) delete row[key];
    return { acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedCount: 0, upsertedId: null };
  });
  const deleteOne = jest.fn().mockImplementation(async (filter: Record<string, string>) => {
    const row = storage.get(filter._id);
    return { acknowledged: true, deletedCount: row && matches(row, filter) && storage.delete(filter._id) ? 1 : 0 };
  });
  const updateMany = jest.fn().mockImplementation(async (filter: Record<string, unknown>, update: Update) => {
    let modifiedCount = 0;
    for (const row of storage.values()) {
      if (!matches(row, filter)) continue;
      if (update.$unset) for (const key of Object.keys(update.$unset)) delete row[key];
      if (update.$set) Object.assign(row, structuredClone(update.$set));
      modifiedCount++;
    }
    return { acknowledged: true, matchedCount: modifiedCount, modifiedCount, upsertedCount: 0, upsertedId: null };
  });
  Object.assign(mongoModel.collection, { insertOne, findOne, find, updateOne, deleteOne, updateMany });
  return { mongoModel, storage };
}

describe('Notes and folders API', () => {
  let app: INestApplication;
  let base: string;
  const notes = mockCollection(model('NotesApiTestNotes', NoteSchema));
  const folders = mockCollection(model('NotesApiTestFolders', NoteFolderSchema));

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [NotesController, FoldersController],
      providers: [
        NotesService,
        { provide: getModelToken(Note.name), useValue: notes.mongoModel },
        { provide: getModelToken(NoteFolder.name), useValue: folders.mongoModel },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useClass(TestAuthGuard)
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.setGlobalPrefix('api');
    app.useLogger(false);
    await app.listen(0, '127.0.0.1');
    base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api`;
  });

  beforeEach(() => {
    notes.storage.clear();
    folders.storage.clear();
  });

  afterAll(async () => { await app.close(); });

  function call(method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, data?: unknown, user = 'alice') {
    return axios.request({
      method, url: `${base}${path}`, data, validateStatus: () => true,
      headers: user ? { Authorization: `Bearer ${user}` } : {},
    });
  }

  it('requires authentication and returns empty arrays for a user with no data', async () => {
    expect((await call('get', '/notes', undefined, '')).status).toBe(401);
    expect((await call('get', '/folders', undefined, '')).status).toBe(401);
    expect((await call('get', '/notes')).data).toEqual([]);
    expect((await call('get', '/folders')).data).toEqual([]);
  });

  it('creates, lists, gets and updates notes including nested checklist items', async () => {
    const created = await call('post', '/notes', {
      title: 'Ui Tasks', content: 'Body', color: '#fef3c7', folderId: 'work',
      checklistItems: [{ id: 'item-1', text: '', checked: false, order: 0 }],
    });
    expect(created.status).toBe(201);
    expect(created.data).toEqual({
      id: expect.any(String), title: 'Ui Tasks', content: 'Body', color: '#fef3c7',
      folderId: 'work', favorite: false, deleted: false, deletedAt: null,
      isChecklist: false, checklistItems: [{ id: 'item-1', text: '', checked: false, order: 0 }],
      createdAt: expect.any(String), updatedAt: expect.any(String),
    });
    expect(new Date(created.data.createdAt).toISOString()).toBe(created.data.createdAt);
    expect((await call('get', `/notes/${created.data.id}`)).data).toEqual(created.data);
    expect((await call('get', '/notes')).data).toEqual([created.data]);

    const put = await call('put', `/notes/${created.data.id}`, {
      title: 'Updated', isChecklist: true, favorite: true,
      checklistItems: [{ id: 'item-1', text: 'Done', checked: true, order: 0 }],
    });
    expect(put.status).toBe(200);
    expect(put.data).toMatchObject({ title: 'Updated', content: 'Body', folderId: 'work', favorite: true, isChecklist: true,
      checklistItems: [{ id: 'item-1', text: 'Done', checked: true, order: 0 }] });
    const patch = await call('patch', `/notes/${created.data.id}`, { favorite: false });
    expect(patch.data).toMatchObject({ title: 'Updated', favorite: false });
    expect((await call('patch', `/notes/${created.data.id}`, { checklistItems: [{ id: 'bad' }] })).status).toBe(400);
    expect((await call('put', `/notes/${created.data.id}`, { folderId: null })).data.folderId).toBeUndefined();
  });

  it('preserves supplied IDs, defaults and timestamps, and soft-deletes and restores notes', async () => {
    const created = await call('post', '/notes', { id: 'client-id', createdAt: '2025-01-01T00:00:00.000Z' });
    expect(created.data).toMatchObject({
      id: 'client-id', title: 'Untitled', content: '', color: '#fef3c7', favorite: false,
      deleted: false, deletedAt: null, isChecklist: false, checklistItems: [], createdAt: '2025-01-01T00:00:00.000Z',
    });
    const deleted = await call('put', '/notes/client-id', { deleted: true });
    expect(deleted.data.deletedAt).toEqual(expect.any(String));
    expect((await call('get', '/notes')).data[0].deleted).toBe(true);
    expect((await call('get', '/notes/client-id')).data.deleted).toBe(true);
    const restored = await call('patch', '/notes/client-id', { deleted: false });
    expect(restored.data.deletedAt).toBeNull();
    expect((await call('delete', '/notes/client-id')).status).toBe(200);
    expect((await call('get', '/notes/client-id')).status).toBe(404);
  });

  it('isolates users and refuses cross-user reads, mutations and deletion', async () => {
    await call('post', '/notes', { id: 'private', title: 'Alice' });
    await call('post', '/folders', { id: 'private-folder', name: 'Alice' });
    expect((await call('get', '/notes', undefined, 'bob')).data).toEqual([]);
    expect((await call('get', '/folders', undefined, 'bob')).data).toEqual([]);
    for (const [method, path, data] of [
      ['get', '/notes/private', undefined], ['put', '/notes/private', { title: 'Bob' }],
      ['patch', '/notes/private', { favorite: true }], ['delete', '/notes/private', undefined],
      ['put', '/folders/private-folder', { name: 'Bob' }], ['delete', '/folders/private-folder', undefined],
    ] as const) {
      expect((await call(method, path, data, 'bob')).status).toBe(404);
    }
    expect((await call('post', '/notes', { id: 'private' }, 'bob')).status).toBe(409);
    expect((await call('post', '/folders', { id: 'private-folder' }, 'bob')).status).toBe(409);
    expect((await call('get', '/notes/private')).data.title).toBe('Alice');
  });

  it('creates and updates folders and unassigns only their owner notes on deletion', async () => {
    const folder = await call('post', '/folders', { id: 'work', name: 'Work', icon: 'briefcase', color: '#2196F3', order: 2 });
    expect(folder.status).toBe(201);
    expect(folder.data).toEqual({
      id: 'work', name: 'Work', icon: 'briefcase', color: '#2196F3', order: 2, createdAt: expect.any(String),
    });
    await call('post', '/folders', { id: 'first', name: 'First', order: 1 });
    expect((await call('get', '/folders')).data.map((item) => item.id)).toEqual(['first', 'work']);
    expect((await call('put', '/folders/work', { name: 'Renamed', order: 0 })).data.name).toBe('Renamed');
    expect((await call('get', '/folders')).data.map((item) => item.id)).toEqual(['work', 'first']);
    await call('post', '/notes', { id: 'mine', folderId: 'work' });
    await call('post', '/notes', { id: 'theirs', folderId: 'work' }, 'bob');
    expect((await call('delete', '/folders/work')).status).toBe(200);
    expect((await call('get', '/notes/mine')).data.folderId).toBeUndefined();
    expect((await call('get', '/notes/theirs', undefined, 'bob')).data.folderId).toBe('work');
    expect((await call('delete', '/folders/work')).status).toBe(404);
  });

  it('handles an empty PUT as moving a note out of its folder', async () => {
    await call('post', '/notes', { id: 'move', folderId: 'work' });
    expect((await call('patch', '/notes/move', {})).data.folderId).toBe('work');
    expect((await call('put', '/notes/move', {})).data.folderId).toBeUndefined();
  });
});
