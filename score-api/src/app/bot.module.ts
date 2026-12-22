import { Module } from '@nestjs/common';
import { BotController, ChatController } from './controllers/bot.controller';
import { BotService } from './service/bot.service';
import { AuthModule } from './auth.module';
import { ThreadsModule } from './threads.module';
import { MessagesModule } from './messages.module';
import { ChatWebsocketService } from './service/chat-websocket.service';

@Module({
  imports: [AuthModule, ThreadsModule, MessagesModule],
  controllers: [BotController, ChatController],
  providers: [BotService, ChatWebsocketService],
  exports: [BotService],
})
export class BotModule {}