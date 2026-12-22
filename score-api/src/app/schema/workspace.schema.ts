import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class Project {
  @Prop({ type: String, default: () => randomUUID() }) _id: string;
  @Prop({ type: String, required: true, index: true }) userId: string;
  @Prop() name?: string;
  @Prop() title?: string;
  @Prop() description?: string;
  @Prop() status?: string;
  @Prop() priority?: string;
  @Prop() color?: string;
  @Prop() icon?: string;
  @Prop() startDate?: string;
  @Prop() endDate?: string;
  @Prop() dueDate?: string;
  @Prop() archived?: boolean;
  @Prop() favorite?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

@Schema({ timestamps: true })
export class Task {
  @Prop({ type: String, default: () => randomUUID() }) _id: string;
  @Prop({ type: String, required: true, index: true }) userId: string;
  @Prop({ type: String, required: true, index: true }) projectId: string;
  @Prop() title?: string;
  @Prop() name?: string;
  @Prop() description?: string;
  @Prop() status?: string;
  @Prop() priority?: string;
  @Prop() dueDate?: string;
  @Prop() assignedTo?: string;
  @Prop() assignee?: string;
  @Prop() assigneeId?: string;
  @Prop() completed?: boolean;
  @Prop({ type: [String] }) tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

@Schema({ timestamps: true })
export class Bookmark {
  @Prop({ type: String, default: () => randomUUID() }) _id: string;
  @Prop({ type: String, required: true, index: true }) userId: string;
  @Prop() title?: string;
  @Prop() name?: string;
  @Prop({ required: true }) url: string;
  @Prop() description?: string;
  @Prop() category?: string;
  @Prop() folder?: string;
  @Prop() folderId?: string;
  @Prop() icon?: string;
  @Prop() favicon?: string;
  @Prop() favorite?: boolean;
  @Prop({ type: [String] }) tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type ProjectDocument = HydratedDocument<Project>;
export type TaskDocument = HydratedDocument<Task>;
export type BookmarkDocument = HydratedDocument<Bookmark>;
export const ProjectSchema = SchemaFactory.createForClass(Project);
export const TaskSchema = SchemaFactory.createForClass(Task);
export const BookmarkSchema = SchemaFactory.createForClass(Bookmark);
ProjectSchema.index({ userId: 1, createdAt: -1 });
TaskSchema.index({ userId: 1, projectId: 1 });
BookmarkSchema.index({ userId: 1, createdAt: -1 });
