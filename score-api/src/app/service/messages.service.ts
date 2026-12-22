import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Message, MessageDocument } from '../schema/message.schema';
import { ThreadsService } from './threads.service';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    private readonly threads: ThreadsService,
  ) {}

  async findByThread(threadId: string, userId?: string): Promise<MessageDocument[]> {
    if (!isValidObjectId(threadId)) throw new NotFoundException('Thread not found');
    if (userId) await this.threads.owned(userId, threadId);
    return this.messageModel
      .find({ threadId })
      .sort({ createdAt: 1 })
      .exec();
  }

  async create(threadId: string, userId: string, content: string, sender: 'user' | 'bot', metadata?: any): Promise<MessageDocument> {
    await this.threads.owned(userId, threadId);
    const message = new this.messageModel({
      threadId,
      userId,
      content,
      sender,
      metadata,
    });
    const saved = await message.save();
    await this.threads.updateLastMessage(threadId);
    return saved;
  }
}