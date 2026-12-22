import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ThreadsService } from '../service/threads.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CreateThreadDto } from '../dto/chat.dto';

@ApiTags('Threads')
@ApiBearerAuth()
@Controller('threads')
@UseGuards(JwtAuthGuard)
export class ThreadsController {
  constructor(private readonly threadsService: ThreadsService) {}

  @Get()
  async findAll(@Request() req) {
    return this.threadsService.findAllByUser(req.user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a chat thread' })
  create(@Request() req, @Body() dto: CreateThreadDto) {
    return this.threadsService.create(req.user.userId, dto.title || 'New chat');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an owned chat thread' })
  get(@Request() req, @Param('id') id: string) {
    return this.threadsService.owned(req.user.userId, id);
  }
}
