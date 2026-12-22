import { BadRequestException, CanActivate, ExecutionContext, INestApplication, NotFoundException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Model, Types } from 'mongoose';
import axios from 'axios';
import { AddressInfo } from 'net';
import { WebSocket } from 'ws';
import { AuthService } from '../service/auth.service';
import { BotService } from '../service/bot.service';
import { MessagesService } from '../service/messages.service';
import { OrderService } from '../service/order.service';
import { ProductService } from '../service/product.service';
import { ThreadsService } from '../service/threads.service';
import { WorkspaceService } from '../service/workspace.service';
import { BookmarkDocument, ProjectDocument, TaskDocument } from '../schema/workspace.schema';
import { UserDocument } from '../schema/user.schema';
import { PasswordResetTokenDocument } from '../schema/password-reset-token.schema';
import { RefreshTokenDocument } from '../schema/refresh-token.schema';
import { TokenBlacklistDocument } from '../schema/token-blacklist.schema';
import { ProductDocument } from '../schema/product.schema';
import { OrderDocument } from '../schema/order.schema';
import { MessageDocument } from '../schema/message.schema';
import { ThreadDocument } from '../schema/thread.schema';
import { CartService } from '../service/cart.service';
import { ChatWebsocketService } from '../service/chat-websocket.service';
import { ChatController } from './bot.controller';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

const userId = '507f1f77bcf86cd799439011';
const otherId = '507f1f77bcf86cd799439012';
const orderId = '507f1f77bcf86cd799439013';
const query = <T>(value: T) => ({ exec: async () => value, sort: () => query(value), skip: () => query(value), limit: () => query(value), select: () => query(value), then: (resolve: (value: T) => unknown, reject?: (reason: unknown) => unknown) => Promise.resolve(value).then(resolve, reject) });

function workspaceModel() {
  const rows = new Map<string, Record<string, unknown>>();
  const model = Object.assign(function (value: Record<string, unknown>) {
    const row = { ...value, _id: typeof value._id === 'string' ? value._id : new Types.ObjectId().toString() };
    return Object.assign(row, { toObject: () => ({ ...row }), save: async () => { rows.set(row._id, row); return row; } });
  }, {
    findOne: (filter: Record<string, string>) => query([...rows.values()].find((row) => Object.entries(filter).every(([key, value]) => row[key] === value))),
    find: (filter: Record<string, string>) => query([...rows.values()].filter((row) => Object.entries(filter).every(([key, value]) => row[key] === value))),
    deleteOne: (filter: Record<string, string>) => query([...rows.values()].filter((row) => Object.entries(filter).every(([key, value]) => row[key] === value)).map((row) => rows.delete(row._id as string))),
    deleteMany: (filter: Record<string, string>) => query([...rows.values()].filter((row) => Object.entries(filter).every(([key, value]) => row[key] === value)).map((row) => rows.delete(row._id as string))),
  });
  return model;
}

describe('missing frontend APIs', () => {
  it('persists projects, nested tasks and bookmarks and enforces ownership and project cascade', async () => {
    const projects = workspaceModel();
    const tasks = workspaceModel();
    const bookmarks = workspaceModel();
    const service = new WorkspaceService(projects as unknown as Model<ProjectDocument>, tasks as unknown as Model<TaskDocument>, bookmarks as unknown as Model<BookmarkDocument>);
    const project = await service.createProject(userId, { id: 'project', name: 'Work' });
    expect(project).toMatchObject({ id: 'project', name: 'Work' });
    expect(project).not.toHaveProperty('userId');
    expect((await service.createTask(userId, { id: 'task', title: 'Ship' }, project.id))).toMatchObject({ id: 'task', projectId: project.id });
    expect((await service.listTasks(userId, project.id))).toHaveLength(1);
    await expect(service.getTask(otherId, 'task', project.id)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.createTask(userId, { title: 'No project' })).rejects.toBeInstanceOf(BadRequestException);
    expect((await service.createBookmark(userId, { id: 'bookmark', url: 'https://example.test', tags: ['work'] }))).toMatchObject({ id: 'bookmark', tags: ['work'] });
    await expect(service.getBookmark(otherId, 'bookmark')).rejects.toBeInstanceOf(NotFoundException);
    await service.deleteProject(userId, project.id);
    expect(await service.listTasks(userId)).toEqual([]);
    expect(await service.listBookmarks(userId)).toHaveLength(1);
  });

  it('issues unique refresh tokens, rotates them once, rejects access tokens and revokes sessions', async () => {
    const tokens = new Map<string, Record<string, unknown>>();
    const user = { _id: new Types.ObjectId(userId), email: 'user@example.test', firstName: 'A', lastName: 'B', password: 'hash' };
    const users = { findById: () => query(user) };
    const refresh = {
      create: async (row: Record<string, unknown>) => { tokens.set(row.tokenHash as string, row); },
      findOneAndDelete: (filter: Record<string, unknown>) => query((() => {
        const row = tokens.get(filter.tokenHash as string);
        if (!row || row.userId !== filter.userId || row.sessionId !== filter.sessionId) return null;
        tokens.delete(filter.tokenHash as string);
        return row;
      })()),
      deleteMany: (filter: Record<string, string>) => { for (const [key, row] of tokens) if (row.sessionId === filter.sessionId) tokens.delete(key); return query(undefined); },
    };
    const jwt = new JwtService({ secret: 'test-secret', signOptions: { expiresIn: '24h' } });
    const service = new AuthService(users as unknown as Model<UserDocument>, {} as Model<TokenBlacklistDocument>, {} as Model<PasswordResetTokenDocument>, refresh as unknown as Model<RefreshTokenDocument>, jwt, new ConfigService());
    const first = await service['issueTokens'](user as unknown as UserDocument);
    expect(first.refreshToken).toBe(first.refresh_token);
    const second = await service.refreshToken(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(second.access_token).not.toBe(first.access_token);
    expect(jwt.verify(second.refreshToken).exp - jwt.verify(second.refreshToken).iat).toBe(604800);
    await expect(service.refreshToken(first.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.refreshToken(second.access_token)).rejects.toBeInstanceOf(UnauthorizedException);
    await service.logoutSession(jwt.verify(second.refreshToken).sessionId);
    await expect(service.refreshToken(second.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns public users and forbids deleting another account', async () => {
    const user = { _id: new Types.ObjectId(userId), email: 'user@example.test', firstName: 'A', lastName: 'B', password: 'hidden', fcmToken: 'hidden', isActive: true };
    const users = { find: () => query([user]), findById: () => query(user), countDocuments: () => query(1) };
    const service = new AuthService(users as unknown as Model<UserDocument>, {} as Model<TokenBlacklistDocument>, {} as Model<PasswordResetTokenDocument>, {} as Model<RefreshTokenDocument>, new JwtService(), new ConfigService());
    expect(await service.getUsers()).toEqual([{ id: userId, email: user.email, firstName: 'A', lastName: 'B', isActive: true }]);
    expect(await service.listUsers()).toMatchObject({ data: [expect.not.objectContaining({ password: expect.anything() })], page: 1, totalItems: 1 });
    await expect(service.deleteUser(userId, otherId)).rejects.toMatchObject({ status: 403 });
  });

  it('updates products and order status and derives invoices from owned orders only', async () => {
    const product = { _id: new Types.ObjectId(orderId), name: 'Old', title: 'Old', category: 'products', price: '10', image: 'image' };
    const products = { findByIdAndUpdate: jest.fn(() => query(product)), findById: jest.fn(() => query(product)), deleteOne: jest.fn(() => query({ deletedCount: 1 })) };
    const productService = new ProductService(products as unknown as Model<ProductDocument>);
    expect(await productService.updateProduct(orderId, { name: 'Old', title: 'Old', category: 'products', price: '10', image: 'image' })).toMatchObject({ id: orderId });
    await productService.deleteProduct(orderId);
    expect(products.deleteOne).toHaveBeenCalledWith({ _id: orderId });
    const order = { _id: new Types.ObjectId(orderId), userId: new Types.ObjectId(userId), items: [], total: 10, date: new Date(), status: 'pending' };
    const orders = {
      findOne: jest.fn((filter) => query(filter.userId.toString() === userId ? order : null)),
      findOneAndUpdate: jest.fn((filter, update) => query(filter.userId.toString() === userId ? { ...order, ...update.$set } : null)),
    };
    const service = new OrderService(orders as unknown as Model<OrderDocument>, {} as CartService);
    expect(await service.updateStatus(userId, orderId, 'shipped')).toMatchObject({ id: orderId, status: 'shipped' });
    expect(await service.getInvoice(userId, orderId)).toMatchObject({ id: orderId, orderId, invoiceNumber: orderId, total: 10 });
    await expect(service.getInvoice(otherId, orderId)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.updateStatus(otherId, orderId, 'shipped')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('persists both sides of a chat and restricts history to the thread owner', async () => {
    const threadId = orderId;
    const threads = { owned: jest.fn(async (user, id) => { if (user !== userId || id !== threadId) throw new NotFoundException(); return { _id: new Types.ObjectId(threadId) }; }), create: jest.fn(async () => ({ _id: new Types.ObjectId(threadId) })), updateLastMessage: jest.fn() };
    const saved: Record<string, unknown>[] = [];
    const messagesModel = Object.assign(function (value: Record<string, unknown>) { return { ...value, save: async () => { saved.push(value); return value; } }; }, { find: jest.fn(() => query(saved)) });
    const messages = new MessagesService(messagesModel as unknown as Model<MessageDocument>, threads as unknown as ThreadsService);
    const bot = new BotService(threads as unknown as ThreadsService, messages);
    const response = await bot.assistant(userId, 'weather', threadId);
    expect(response).toMatchObject({ threadId, intent: 'weather', message: expect.any(String), reply: expect.any(String) });
    expect(saved.map((message) => message.sender)).toEqual(['user', 'bot']);
    expect(await messages.findByThread(threadId, userId)).toHaveLength(2);
    await expect(messages.findByThread(threadId, otherId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('serves the assistant over authenticated HTTP and WebSocket routes', async () => {
    const jwt = new JwtService({ secret: 'test-secret' });
    const token = jwt.sign({ sub: userId });
    const bot = { assistant: jest.fn(async (user, text, threadId) => ({ user, message: text, threadId })) };
    class Guard implements CanActivate {
      canActivate(context: ExecutionContext) {
        const req = context.switchToHttp().getRequest();
        if (req.headers.authorization !== `Bearer ${token}`) throw new UnauthorizedException();
        req.user = { userId };
        return true;
      }
    }
    const module = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [ChatWebsocketService, { provide: JwtService, useValue: jwt }, { provide: BotService, useValue: bot },
        { provide: AuthService, useValue: { isTokenBlacklisted: async () => false } }],
    }).overrideGuard(JwtAuthGuard).useClass(Guard).compile();
    const app: INestApplication = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.setGlobalPrefix('api');
    app.useLogger(false);
    await app.listen(0, '127.0.0.1');
    const port = (app.getHttpServer().address() as AddressInfo).port;
    let socket: WebSocket;
    try {
      const result = await axios.post(`http://127.0.0.1:${port}/api/chat/assistant`, { message: 'hello' }, { headers: { authorization: `Bearer ${token}` } });
      expect(result.status).toBe(201);
      expect(result.data).toMatchObject({ user: userId, message: 'hello' });
      socket = new WebSocket(`ws://127.0.0.1:${port}/api/chat?token=${token}`);
      await new Promise<void>((resolve, reject) => { socket.once('open', () => resolve()); socket.once('error', reject); });
      const response = new Promise<Record<string, unknown>>((resolve) => socket.once('message', (value) => resolve(JSON.parse(value.toString()))));
      socket.send(JSON.stringify({ event: 'message', message: 'websocket', threadId: orderId }));
      expect(await response).toMatchObject({ event: 'message', user: userId, message: 'websocket', threadId: orderId });
    } finally {
      if (socket) socket.terminate();
      await app.close();
    }
  });
});
