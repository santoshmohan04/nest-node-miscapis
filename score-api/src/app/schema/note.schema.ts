import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class ChecklistItem {
  @Prop({ type: String, required: true })
  id: string;

  @Prop({ type: String, default: '' })
  text: string;

  @Prop({ type: Boolean, required: true })
  checked: boolean;

  @Prop({ type: Number, required: true })
  order: number;
}

const ChecklistItemSchema = SchemaFactory.createForClass(ChecklistItem);

@Schema({ timestamps: true })
export class Note {
  @Prop({ type: String, default: () => randomUUID() })
  _id: string;

  @Prop({ type: String, required: true, index: true })
  userId: string;

  @Prop({ type: String, default: 'Untitled' })
  title: string;

  @Prop({ type: String, default: '' })
  content: string;

  @Prop({ type: String, default: '#fef3c7' })
  color: string;

  @Prop({ type: String })
  folderId?: string | null;

  @Prop({ type: Boolean, default: false })
  favorite: boolean;

  @Prop({ type: Boolean, default: false })
  deleted: boolean;

  @Prop({ type: Date, default: null })
  deletedAt: Date | null;

  @Prop({ type: Boolean, default: false })
  isChecklist: boolean;

  @Prop({ type: [ChecklistItemSchema], default: [] })
  checklistItems: ChecklistItem[];

  createdAt: Date;
  updatedAt: Date;
}

export type NoteDocument = HydratedDocument<Note>;
export const NoteSchema = SchemaFactory.createForClass(Note);
NoteSchema.index({ userId: 1, updatedAt: -1 });
NoteSchema.index({ userId: 1, folderId: 1 });
