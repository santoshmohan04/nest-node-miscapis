import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IncomingMessage } from 'http';
import { Duplex } from 'stream';
import { WebSocket, WebSocketServer } from 'ws';
import { AuthService } from './auth.service';
import { BotService } from './bot.service';

@Injectable()
export class ChatWebsocketService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ChatWebsocketService.name);
  private server: WebSocketServer;

  constructor(private readonly adapter: HttpAdapterHost, private readonly jwt: JwtService, private readonly auth: AuthService, private readonly bot: BotService) {}

  onModuleInit() {
    const http = this.adapter.httpAdapter.getHttpServer();
    this.server = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
    http.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
      const path = new URL(request.url, 'http://localhost').pathname;
      if (!['/api/chat', '/api/chat/assistant', '/chat', '/ws', '/ws/chat', '/api/ws'].includes(path)) return;
      void this.authenticate(request).then((userId) => {
        if (!userId) { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
        this.server.handleUpgrade(request, socket, head, (client) => this.connect(client, userId));
      }).catch((error) => {
        this.logger.error('WebSocket authentication failed', error);
        socket.destroy();
      });
    });
  }

  onModuleDestroy() { this.server?.close(); }

  private async authenticate(request: IncomingMessage): Promise<string | undefined> {
    const url = new URL(request.url, 'http://localhost');
    const token = request.headers.authorization?.replace(/^Bearer /i, '') || url.searchParams.get('token');
    if (!token) return;
    let payload: { sub: string; type?: string };
    try { payload = this.jwt.verify(token); } catch { return; }
    if (payload.type === 'refresh' || !payload.sub || await this.auth.isTokenBlacklisted(token)) return;
    return payload.sub;
  }

  private connect(client: WebSocket, userId: string) {
    client.on('error', (error) => this.logger.error('WebSocket error', error));
    client.on('message', (raw) => {
      void this.message(client, userId, raw.toString()).catch((error) => {
        this.logger.error('Chat message failed', error);
        if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ event: 'error', message: error?.message || 'Unable to process chat message' }));
      });
    });
  }

  private async message(client: WebSocket, userId: string, raw: string) {
    let body: { event?: string; type?: string; threadId?: string; message?: string; text?: string; content?: string; data?: Record<string, unknown> };
    try { body = JSON.parse(raw); } catch { throw new Error('Invalid JSON message'); }
    if (!body || typeof body !== 'object') throw new Error('Invalid chat message');
    if (body.event === 'ping' || body.type === 'ping') { client.send(JSON.stringify({ event: 'pong' })); return; }
    const data = body.data && typeof body.data === 'object' ? body.data : body;
    const text = data.message || data.text || data.content;
    if (typeof text !== 'string' || !text.trim()) throw new Error('Message is required');
    if (data.threadId !== undefined && typeof data.threadId !== 'string') throw new Error('Invalid thread ID');
    const result = await this.bot.assistant(userId, text, data.threadId as string | undefined);
    if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ event: 'message', ...result }));
  }
}
