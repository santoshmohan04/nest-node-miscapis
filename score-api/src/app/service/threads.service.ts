import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { Thread, ThreadDocument } from '../schema/thread.schema';

@Injectable()
export class ThreadsService {
  constructor(
    @InjectModel(Thread.name) private threadModel: Model<ThreadDocument>,
  ) {}

  async findAllByUser(userId: string): Promise<ThreadDocument[]> {
    return this.threadModel
      .find({ userId, isActive: true })
      .sort({ lastMessageAt: -1 })
      .exec();
  }

  async create(userId: string, title: string): Promise<ThreadDocument> {
    const thread = new this.threadModel({
      userId,
      title,
      lastMessageAt: new Date(),
    });
    return thread.save();
  }

  async owned(userId: string, threadId: string): Promise<ThreadDocument> {
    if (!isValidObjectId(threadId)) throw new NotFoundException('Thread not found');
    const thread = await this.threadModel.findOne({ _id: threadId, userId, isActive: true }).exec();
    if (!thread) throw new NotFoundException('Thread not found');
    return thread;
  }

  async updateLastMessage(threadId: string): Promise<void> {
    await this.threadModel.findByIdAndUpdate(threadId, {
      lastMessageAt: new Date(),
    });
  }
}