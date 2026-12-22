import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: true })
export class NoteFolder {
  @Prop({ type: String, default: () => randomUUID() })
  _id: string;

  @Prop({ type: String, required: true, index: true })
  userId: string;

  @Prop({ type: String, default: 'Untitled' })
  name: string;

  @Prop({ type: String, default: 'folder' })
  icon: string;

  @Prop({ type: String, default: '#fef3c7' })
  color: string;

  @Prop({ type: Number, default: 0 })
  order: number;

  createdAt: Date;
}

export type NoteFolderDocument = HydratedDocument<NoteFolder>;
export const NoteFolderSchema = SchemaFactory.createForClass(NoteFolder);
NoteFolderSchema.index({ userId: 1, order: 1, createdAt: 1 });
