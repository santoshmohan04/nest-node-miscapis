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
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { Difficulty } from '../schema/recipe.schema';
import { IngredientDto } from './ingredient.dto';
import { RecipeIngredientsConstraint, RecipeInstructionsConstraint } from './recipe-input-validation';

export class CreateRecipeDto {
  @ApiProperty({
    description: 'Recipe title',
    example: 'Chocolate Chip Cookies',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Recipe description',
    example: 'Delicious homemade chocolate chip cookies',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Recipe image URL',
    example: 'https://example.com/recipe.jpg',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @ApiProperty({
    description: 'Cooking time in minutes',
    example: 30,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  cookingTime?: number;

  @ApiProperty({
    description: 'Number of servings',
    example: 4,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  servings?: number;

  @ApiProperty({
    description: 'Difficulty level',
    example: 'medium',
    enum: ['easy', 'medium', 'hard'],
    required: false,
  })
  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @ApiProperty({
    description: 'List of ingredients',
    type: 'array',
    items: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/IngredientDto' }] },
    required: false,
  })
  @IsOptional()
  @Validate(RecipeIngredientsConstraint)
  @Type(() => Object)
  ingredients?: (string | IngredientDto)[];

  @ApiProperty({
    description: 'Step-by-step cooking instructions',
    example: ['Preheat oven to 350°F', 'Mix ingredients', 'Bake for 12 minutes'],
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    required: false,
  })
  @IsOptional()
  @Validate(RecipeInstructionsConstraint)
  instructions?: string | string[];

  @ApiProperty({
    description: 'Author/User ID',
    example: '507f1f77bcf86cd799439011',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  authorId?: string;

  @ApiProperty({
    description: 'Recipe category',
    example: 'desserts',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  category?: string;
}
