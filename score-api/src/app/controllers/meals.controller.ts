import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { MealsService } from '../service/meals.service';
import { CreateMealDto } from '../dto/create-meal.dto';
import { Meal } from '../schema/meal.schema';

@ApiTags('Meals')
@Controller('meals')
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(): Promise<Meal[]> {
    return this.mealsService.findAll();
  }

  @Get(':slug')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('slug') slug: string): Promise<Meal> {
    return this.mealsService.findBySlug(slug);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createMealDto: CreateMealDto,
  ): Promise<Meal> {
    return this.mealsService.create(createMealDto);
  }
}
