import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsArray,
  ArrayMinSize,
  Min,
  IsUrl,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Difficulty } from '../schema/recipe.schema';
import { IngredientDto } from './ingredient.dto';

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
  })
  @IsString()
  @IsNotEmpty()
  description: string;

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
  })
  @IsNumber()
  @Min(1)
  cookingTime: number;

  @ApiProperty({
    description: 'Number of servings',
    example: 4,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  servings: number;

  @ApiProperty({
    description: 'Difficulty level',
    example: 'medium',
    enum: ['easy', 'medium', 'hard'],
  })
  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @ApiProperty({
    description: 'List of ingredients',
    type: [IngredientDto],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => IngredientDto)
  ingredients: IngredientDto[];

  @ApiProperty({
    description: 'Step-by-step cooking instructions',
    example: ['Preheat oven to 350°F', 'Mix ingredients', 'Bake for 12 minutes'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  instructions: string[];

  @ApiProperty({
    description: 'Author/User ID',
    example: '507f1f77bcf86cd799439011',
  })
  @IsString()
  @IsNotEmpty()
  authorId: string;

  @ApiProperty({
    description: 'Recipe category',
    example: 'desserts',
  })
  @IsString()
  @IsNotEmpty()
  category: string;
}
