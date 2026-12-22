import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BotService } from '../service/bot.service';
import { BotIntentDto } from '../dto/bot.dto';
import { CreateMessageDto } from '../dto/chat.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('Bot')
@ApiBearerAuth()
@Controller('bot')
@UseGuards(JwtAuthGuard)
export class BotController {
  constructor(private readonly botService: BotService) {}

  @Post('intent')
  async processIntent(@Body() botIntentDto: BotIntentDto) {
    return this.botService.detectIntent(botIntentDto.text);
  }
}

@ApiTags('Chat')
@ApiBearerAuth()
@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly botService: BotService) {}

  @Post('assistant')
  @ApiOperation({ summary: 'Send a message to the assistant and persist the conversation' })
  assistant(@Request() req, @Body() dto: CreateMessageDto) {
    return this.botService.assistant(req.user.userId, dto.content || dto.text || dto.message, dto.threadId);
  }
}