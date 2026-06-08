import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ExercisesService } from '../service/exercises.service';
import {
  CreateFinishedExerciseDto,
  UpdateFinishedExerciseDto,
  ExerciseStatsDto,
  ExerciseSummaryItemDto,
  FinishedExerciseResponseDto,
} from '../dto/exercise.dto';
import { CreateAvailableExerciseDto } from '../dto/available-exercise.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('Exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @ApiOperation({ summary: 'Get available exercises with optional filters' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category' })
  @ApiQuery({ name: 'difficulty', required: false, description: 'Filter by difficulty' })
  @ApiResponse({
    status: 200,
    description: 'List of available exercises',
    schema: {
      example: [
        {
          id: '507f1f77bcf86cd799439011',
          name: 'Running',
          category: 'cardio',
          difficulty: 'moderate',
        },
      ],
    },
  })
  @UseGuards(JwtAuthGuard)
  @Get('available')
  async getAvailableExercises(
    @Request() req,
    @Query('category') category?: string,
    @Query('difficulty') difficulty?: string,
  ) {
    return this.exercisesService.getAvailableExercises(category, difficulty, req.user.userId);
  }

  @ApiOperation({ summary: 'Create a new available exercise' })
  @ApiBody({ type: CreateAvailableExerciseDto })
  @ApiResponse({
    status: 201,
    description: 'Exercise created successfully',
  })
  @UseGuards(JwtAuthGuard)
  @Post('available')
  async createAvailableExercise(
    @Request() req,
    @Body() createAvailableExerciseDto: CreateAvailableExerciseDto,
  ) {
    return this.exercisesService.createAvailableExercise(
      createAvailableExerciseDto,
      req.user.userId,
    );
  }

  @ApiOperation({ summary: 'Delete an available exercise' })
  @ApiParam({ name: 'id', description: 'Exercise ID' })
  @ApiResponse({
    status: 200,
    description: 'Exercise deleted successfully',
    example: { message: 'Exercise deleted successfully' },
  })
  @UseGuards(JwtAuthGuard)
  @Delete('available/:id')
  async deleteAvailableExercise(@Request() req, @Param('id') id: string) {
    await this.exercisesService.deleteAvailableExercise(id, req.user.userId);
    return { message: 'Exercise deleted successfully' };
  }

  @ApiOperation({ summary: 'Add a finished exercise record' })
  @ApiBody({ type: CreateFinishedExerciseDto })
  @ApiResponse({
    status: 201,
    description: 'Finished exercise recorded successfully',
    type: FinishedExerciseResponseDto,
  })
  @UseGuards(JwtAuthGuard)
  @Post('finished')
  async addFinishedExercise(
    @Request() req: any,
    @Body() createFinishedExerciseDto: CreateFinishedExerciseDto,
  ) {
    return this.exercisesService.addFinishedExercise(
      req.user.userId,
      createFinishedExerciseDto,
    );
  }

  @ApiOperation({ summary: 'Get exercise statistics' })
  @ApiResponse({
    status: 200,
    description: 'Exercise statistics',
    type: ExerciseStatsDto,
    example: {
      totalSessions: 24,
      totalCalories: 7200,
      totalDuration: 720,
      streakDays: 5,
      completionRate: 85.5,
    },
  })
  @UseGuards(JwtAuthGuard)
  @Get('finished/stats')
  async getFinishedExerciseStats(@Request() req) {
    return this.exercisesService.getFinishedExerciseStats(req.user.userId);
  }

  @ApiOperation({ summary: 'Get exercise summary grouped by week or month' })
  @ApiQuery({
    name: 'groupBy',
    required: false,
    enum: ['week', 'month'],
    description: 'Group by week or month',
  })
  @ApiResponse({
    status: 200,
    description: 'Exercise summary',
    schema: {
      example: [
        {
          period: 'Week 3',
          totalSessions: 5,
          totalCalories: 1500,
          totalDuration: 150,
        },
      ],
    },
  })
  @UseGuards(JwtAuthGuard)
  @Get('finished/summary')
  async getFinishedExercisesSummary(
    @Request() req,
    @Query('groupBy') groupBy: 'week' | 'month' = 'week',
  ) {
    return this.exercisesService.getFinishedExercisesSummary(req.user.userId, groupBy);
  }

  @ApiOperation({ summary: 'Get all finished exercises' })
  @ApiResponse({
    status: 200,
    description: 'List of finished exercises',
    isArray: true,
    type: FinishedExerciseResponseDto,
  })
  @UseGuards(JwtAuthGuard)
  @Get('finished')
  async getFinishedExercises(@Request() req: any) {
    return this.exercisesService.getFinishedExercises(req.user.userId);
  }

  @ApiOperation({ summary: 'Update finished exercise record' })
  @ApiParam({ name: 'id', description: 'Exercise record ID' })
  @ApiBody({ type: UpdateFinishedExerciseDto })
  @ApiResponse({
    status: 200,
    description: 'Exercise record updated successfully',
    type: FinishedExerciseResponseDto,
  })
  @UseGuards(JwtAuthGuard)
  @Put('finished/:id')
  async updateFinishedExercise(
    @Request() req,
    @Param('id') id: string,
    @Body() updateDto: UpdateFinishedExerciseDto,
  ) {
    return this.exercisesService.updateFinishedExercise(id, req.user.userId, updateDto);
  }

  @ApiOperation({ summary: 'Delete finished exercise record' })
  @ApiParam({ name: 'id', description: 'Exercise record ID' })
  @ApiResponse({
    status: 200,
    description: 'Exercise record deleted successfully',
    example: { message: 'Exercise record deleted successfully' },
  })
  @UseGuards(JwtAuthGuard)
  @Delete('finished/:id')
  async deleteFinishedExercise(@Request() req, @Param('id') id: string) {
    await this.exercisesService.deleteFinishedExercise(id, req.user.userId);
    return { message: 'Exercise record deleted successfully' };
  }
}
