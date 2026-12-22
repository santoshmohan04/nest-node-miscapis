import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GoalDocument = Goal & Document;

export const GOAL_TYPES = ['weight', 'steps', 'calories', 'workout_frequency', 'custom'] as const;
export const GOAL_STATUSES = ['active', 'completed', 'abandoned'] as const;

@Schema({
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  collection: 'goals',
})
export class Goal {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ required: true })
  weekStart: Date;

  @Prop({ default: null })
  targetSessions: number | null;

  @Prop({ default: null })
  targetCalories: number | null;

  @Prop({ default: null })
  targetMinutes: number | null;

  @Prop({ type: String, enum: GOAL_TYPES })
  type?: typeof GOAL_TYPES[number];

  @Prop({ type: String })
  title?: string;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: Number })
  targetValue?: number;

  @Prop({ type: Number })
  currentValue?: number;

  @Prop({ type: String })
  unit?: string;

  @Prop({ type: Date })
  startDate?: Date;

  @Prop({ type: Date })
  targetDate?: Date;

  @Prop({ type: String, enum: GOAL_STATUSES })
  status?: typeof GOAL_STATUSES[number];

  createdAt?: Date;
  updatedAt?: Date;
}

export const GoalSchema = SchemaFactory.createForClass(Goal);
GoalSchema.index({ userId: 1, weekStart: 1 });
GoalSchema.index({ userId: 1, status: 1, startDate: 1, targetDate: 1 });
