import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  Min,
  IsUrl,
  IsOptional,
  Validate,
} from 'class-validator';
import { Difficulty } from '../schema/recipe.schema';
import { Type } from 'class-transformer';
import { IngredientDto } from './ingredient.dto';
import { RecipeIngredientsConstraint, RecipeInstructionsConstraint } from './recipe-input-validation';

export class UpdateRecipeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  cookingTime?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  servings?: number;

  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @IsOptional()
  @Validate(RecipeIngredientsConstraint)
  @Type(() => Object)
  ingredients?: (string | IngredientDto)[];

  @IsOptional()
  @Validate(RecipeInstructionsConstraint)
  instructions?: string | string[];

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  authorId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  category?: string;
}
