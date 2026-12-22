import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsPositive, IsString, Min } from 'class-validator';
import { GOAL_STATUSES, GOAL_TYPES } from '../schema/goal.schema';

export class CreateGoalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  createdAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  updatedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @IsPositive()
  targetSessions?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @IsPositive()
  targetCalories?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @IsPositive()
  targetMinutes?: number;

  @ApiPropertyOptional({ enum: GOAL_TYPES })
  @IsOptional()
  @IsIn(GOAL_TYPES)
  type?: typeof GOAL_TYPES[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  targetValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  currentValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  targetDate?: string;

  @ApiPropertyOptional({ enum: GOAL_STATUSES })
  @IsOptional()
  @IsIn(GOAL_STATUSES)
  status?: typeof GOAL_STATUSES[number];
}

export class GoalProgressInputDto {
  @ApiProperty()
  @IsNumber()
  @Min(0)
  currentValue: number;
}

export class GoalQueryDto {
  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page?: number = 0;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  size?: number = 20;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  limit?: number;

  @ApiPropertyOptional({ enum: GOAL_TYPES })
  @IsOptional()
  @IsIn(GOAL_TYPES)
  type?: typeof GOAL_TYPES[number];

  @ApiPropertyOptional({ enum: GOAL_STATUSES })
  @IsOptional()
  @IsIn(GOAL_STATUSES)
  status?: typeof GOAL_STATUSES[number];

  @ApiPropertyOptional({ description: 'Sort field and direction, e.g. createdAt,desc' })
  @IsOptional()
  @IsString()
  sort?: string;
}

export class GoalResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: GOAL_TYPES })
  type: typeof GOAL_TYPES[number];

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty()
  targetValue: number;

  @ApiProperty()
  currentValue: number;

  @ApiProperty()
  unit: string;

  @ApiProperty()
  startDate: string;

  @ApiProperty()
  targetDate: string;

  @ApiProperty({ enum: GOAL_STATUSES })
  status: typeof GOAL_STATUSES[number];

  @ApiPropertyOptional()
  createdAt?: string;

  @ApiPropertyOptional()
  updatedAt?: string;
}

export class GoalProgressDto extends GoalResponseDto {
  userId: string;
  weekStart: Date;
  targetSessions: number | null;
  targetCalories: number | null;
  targetMinutes: number | null;
  progress: { sessions: number; calories: number; minutes: number };
}

export class GoalsPageDto {
  @ApiProperty({ type: [GoalResponseDto] })
  content: GoalResponseDto[];

  @ApiProperty()
  pageable: { pageNumber: number; pageSize: number; offset: number; paged: boolean; unpaged: boolean; sort: { sorted: boolean; empty: boolean; unsorted: boolean } };

  @ApiProperty()
  last: boolean;

  @ApiProperty()
  totalElements: number;

  @ApiProperty()
  totalPages: number;

  @ApiProperty()
  size: number;

  @ApiProperty()
  number: number;

  @ApiProperty()
  sort: { sorted: boolean; empty: boolean; unsorted: boolean };

  @ApiProperty()
  first: boolean;

  @ApiProperty()
  numberOfElements: number;

  @ApiProperty()
  empty: boolean;
}
