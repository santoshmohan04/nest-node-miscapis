import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ValidationPipe,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiExtraModels,
} from '@nestjs/swagger';
import { RecipesService } from '../service/recipes.service';
import { CreateRecipeDto } from '../dto/create-recipe.dto';
import { UpdateRecipeDto } from '../dto/update-recipe.dto';
import { RecipeQueryDto } from '../dto/recipe-query.dto';
import { PaginatedRecipesWithRatingsResponseDto } from '../dto/recipe-with-rating.dto';
import { RecipeWithRatingDto } from '../dto/recipe-with-rating.dto';
import { Recipe } from '../schema/recipe.schema';
import { OptionalJwtAuthGuard } from '../guards/optional-jwt-auth.guard';
import { IngredientDto } from '../dto/ingredient.dto';

@ApiTags('Recipes')
@ApiExtraModels(IngredientDto)
@Controller('recipes')
export class RecipesController {
  constructor(private readonly recipesService: RecipesService) {}

  @ApiOperation({ summary: 'Create a new recipe' })
  @ApiBody({ type: CreateRecipeDto })
  @ApiResponse({
    status: 201,
    description: 'Recipe created successfully',
    schema: {
      example: {
        _id: '507f1f77bcf86cd799439011',
        title: 'Chocolate Chip Cookies',
        description: 'Delicious homemade chocolate chip cookies',
        imageUrl: 'https://example.com/recipe.jpg',
        cookingTime: 30,
        servings: 4,
        difficulty: 'medium',
        ingredients: [
          {
            name: 'flour',
            quantity: 2,
            unit: 'cups',
          },
        ],
        instructions: ['Preheat oven', 'Mix ingredients', 'Bake'],
        authorId: '507f1f77bcf86cd799439011',
        category: 'desserts',
        createdAt: '2024-01-15T10:30:00Z',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OptionalJwtAuthGuard)
  async create(
    @Body(ValidationPipe) createRecipeDto: CreateRecipeDto,
    @Request() req: { user?: { userId: string } },
  ): Promise<Recipe> {
    return this.recipesService.create({
      ...createRecipeDto,
      ...(req.user?.userId && !createRecipeDto.authorId ? { authorId: req.user.userId } : {}),
    });
  }

  @ApiOperation({ summary: 'Get all recipes with pagination and filters' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({ name: 'search', required: false, description: 'Search by title or description' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category' })
  @ApiQuery({ name: 'difficulty', required: false, description: 'Filter by difficulty' })
  @ApiQuery({ name: 'authorId', required: false, description: 'Filter by author' })
  @ApiResponse({
    status: 200,
    description: 'List of recipes with ratings',
    type: PaginatedRecipesWithRatingsResponseDto,
    example: {
      data: [
        {
          _id: '507f1f77bcf86cd799439011',
          title: 'Chocolate Chip Cookies',
          averageRating: 4.5,
          ratings: [],
        },
      ],
      page: 1,
      totalPages: 5,
      totalItems: 50,
    },
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query(ValidationPipe) queryDto: RecipeQueryDto,
  ): Promise<PaginatedRecipesWithRatingsResponseDto> {
    return this.recipesService.findAll(queryDto);
  }

  @ApiOperation({ summary: 'Get recipe details by ID' })
  @ApiParam({ name: 'id', description: 'Recipe ID' })
  @ApiResponse({
    status: 200,
    description: 'Recipe details with rating information',
    type: RecipeWithRatingDto,
    example: {
      _id: '507f1f77bcf86cd799439011',
      title: 'Chocolate Chip Cookies',
      averageRating: 4.5,
      ratings: [
        {
          userId: '507f1f77bcf86cd799439012',
          rating: 5,
          createdAt: '2024-01-15T10:30:00Z',
        },
      ],
    },
  })
  @ApiResponse({ status: 404, description: 'Recipe not found' })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string): Promise<RecipeWithRatingDto> {
    return this.recipesService.findOne(id);
  }

  @ApiOperation({ summary: 'Update recipe by ID' })
  @ApiParam({ name: 'id', description: 'Recipe ID' })
  @ApiBody({ type: UpdateRecipeDto })
  @ApiResponse({
    status: 200,
    description: 'Recipe updated successfully',
    schema: {
      example: {
        _id: '507f1f77bcf86cd799439011',
        title: 'Updated Recipe Title',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Recipe not found' })
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body(ValidationPipe) updateRecipeDto: UpdateRecipeDto,
  ): Promise<Recipe> {
    return this.recipesService.update(id, updateRecipeDto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Partially update a recipe' })
  @ApiBody({ type: UpdateRecipeDto })
  async patch(
    @Param('id') id: string,
    @Body(ValidationPipe) updateRecipeDto: UpdateRecipeDto,
  ): Promise<Recipe> {
    return this.recipesService.update(id, updateRecipeDto);
  }

  @ApiOperation({ summary: 'Delete recipe by ID' })
  @ApiParam({ name: 'id', description: 'Recipe ID to delete' })
  @ApiResponse({
    status: 200,
    description: 'Recipe deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Recipe not found' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string): Promise<Recipe> {
    return this.recipesService.remove(id);
  }
}
