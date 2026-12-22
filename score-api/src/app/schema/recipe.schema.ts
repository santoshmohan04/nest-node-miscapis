import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type RecipeDocument = Recipe & Document;

export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

@Schema({ _id: false })
export class Ingredient {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true })
  unit: string;
}

export const IngredientSchema = SchemaFactory.createForClass(Ingredient);

@Schema({ timestamps: true, toJSON: { virtuals: true } })
export class Recipe {
  id?: string;

  @Prop({ required: true })
  title: string;

  @Prop()
  description?: string;

  @Prop()
  imageUrl: string;

  @Prop()
  cookingTime?: number; // in minutes

  @Prop()
  servings?: number;

  @Prop({ required: true, enum: Difficulty, default: Difficulty.EASY })
  difficulty: Difficulty;

  @Prop({ type: [MongooseSchema.Types.Mixed], default: [] })
  ingredients: (string | Ingredient)[];

  @Prop({ type: MongooseSchema.Types.Mixed, default: [] })
  instructions: string | string[];

  @Prop()
  authorId?: string;

  @Prop()
  category?: string;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export const RecipeSchema = SchemaFactory.createForClass(Recipe);

// Create indexes for query optimization
RecipeSchema.index({ title: 'text', description: 'text' });
RecipeSchema.index({ category: 1 });
RecipeSchema.index({ difficulty: 1 });
RecipeSchema.index({ authorId: 1 });
RecipeSchema.index({ createdAt: -1 });
