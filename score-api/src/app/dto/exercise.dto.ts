import { IsNotEmpty, IsString, IsNumber, IsDate, IsEnum, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFinishedExerciseDto {
  @ApiProperty({
    description: 'Exercise name',
    example: 'Running',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Exercise duration in minutes',
    example: 30,
  })
  @IsNumber()
  @IsNotEmpty()
  duration: number;

  @ApiProperty({
    description: 'Calories burned',
    example: 300,
  })
  @IsNumber()
  @IsNotEmpty()
  calories: number;

  @ApiProperty({
    description: 'Date of exercise',
    example: '2024-01-15T10:30:00Z',
  })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  date: Date;

  @ApiProperty({
    description: 'Exercise state',
    example: 'completed',
    enum: ['completed', 'cancelled'],
  })
  @IsEnum(['completed', 'cancelled'])
  @IsNotEmpty()
  state: 'completed' | 'cancelled';
}

export class UpdateFinishedExerciseDto {
  @ApiProperty({
    description: 'Exercise name',
    example: 'Running',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiProperty({
    description: 'Exercise duration in minutes',
    example: 30,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiProperty({
    description: 'Calories burned',
    example: 300,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  calories?: number;

  @ApiProperty({
    description: 'Exercise state',
    example: 'completed',
    enum: ['completed', 'cancelled'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['completed', 'cancelled'])
  state?: 'completed' | 'cancelled';
}

export class ExerciseResponseDto {
  @ApiProperty({
    description: 'Exercise ID',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'Exercise name',
    example: 'Running',
  })
  name: string;

  @ApiProperty({
    description: 'Duration in minutes',
    example: 30,
  })
  duration: number;

  @ApiProperty({
    description: 'Calories burned',
    example: 300,
  })
  calories: number;

  @ApiProperty({
    description: 'Date of exercise',
    example: '2024-01-15T10:30:00Z',
    required: false,
  })
  date?: Date;

  @ApiProperty({
    description: 'Exercise state',
    example: 'completed',
    required: false,
  })
  state?: 'completed' | 'cancelled';

  @ApiProperty({
    description: 'Exercise category',
    example: 'cardio',
    required: false,
  })
  category?: string;

  @ApiProperty({
    description: 'Difficulty level',
    example: 'moderate',
    required: false,
  })
  difficulty?: string;

  @ApiProperty({
    description: 'User ID',
    example: '507f1f77bcf86cd799439012',
    required: false,
  })
  userId?: string | null;
}

export class FinishedExerciseResponseDto extends ExerciseResponseDto {
  @ApiProperty({
    description: 'User ID (always present for finished exercises)',
    example: '507f1f77bcf86cd799439012',
  })
  userId: string;

  @ApiProperty({
    description: 'Date of exercise (always present)',
    example: '2024-01-15T10:30:00Z',
  })
  date: Date;

  @ApiProperty({
    description: 'Exercise state (always present)',
    example: 'completed',
  })
  state: 'completed' | 'cancelled';
}

export class ExerciseStatsDto {
  @ApiProperty({
    description: 'Total exercise sessions',
    example: 24,
  })
  totalSessions: number;

  @ApiProperty({
    description: 'Total calories burned',
    example: 7200,
  })
  totalCalories: number;

  @ApiProperty({
    description: 'Total duration in minutes',
    example: 720,
  })
  totalDuration: number;

  @ApiProperty({
    description: 'Current streak in days',
    example: 5,
  })
  streakDays: number;

  @ApiProperty({
    description: 'Completion rate (percentage)',
    example: 85.5,
  })
  completionRate: number;
}

export class ExerciseSummaryItemDto {
  @ApiProperty({
    description: 'Period label (week or month)',
    example: 'Week 3',
  })
  period: string;

  @ApiProperty({
    description: 'Total sessions in period',
    example: 5,
  })
  totalSessions: number;

  @ApiProperty({
    description: 'Total calories in period',
    example: 1500,
  })
  totalCalories: number;

  @ApiProperty({
    description: 'Total duration in period (minutes)',
    example: 150,
  })
  totalDuration: number;
}
