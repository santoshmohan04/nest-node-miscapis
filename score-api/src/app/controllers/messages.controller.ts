import { Body, Controller, Get, Param, Post, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { MessagesService } from '../service/messages.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CreateMessageDto } from '../dto/chat.dto';
import { ThreadsService } from '../service/threads.service';

@ApiTags('Messages')
@ApiBearerAuth()
@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService, private readonly threads: ThreadsService) {}

  @Get(':threadId')
  async findByThread(@Param('threadId') threadId: string, @Request() req) {
    return this.messagesService.findByThread(threadId, req.user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a message in an owned thread' })
  async create(@Request() req, @Body() dto: CreateMessageDto) {
    const threadId = dto.threadId || (await this.threads.create(req.user.userId, 'New chat'))._id.toString();
    return this.messagesService.create(threadId, req.user.userId, dto.content || dto.text || dto.message, 'user');
  }

  @Post(':threadId')
  @ApiOperation({ summary: 'Create a message in the specified owned thread' })
  createInThread(@Request() req, @Param('threadId') threadId: string, @Body() dto: CreateMessageDto) {
    return this.messagesService.create(threadId, req.user.userId, dto.content || dto.text || dto.message, 'user');
  }
}