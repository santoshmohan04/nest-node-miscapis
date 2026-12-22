import { Controller, Post, Get, Put, Patch, Delete, Body, UseGuards, Request, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { GoalsService } from '../service/goals.service';
import { CreateGoalDto, GoalProgressInputDto, GoalQueryDto, GoalResponseDto, GoalsPageDto } from '../dto/goal.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@ApiTags('Goals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('goals')
export class GoalsController {
  constructor(private readonly goalsService: GoalsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a goal or set the legacy weekly goal' })
  @ApiBody({ type: CreateGoalDto })
  @ApiResponse({ status: 201, type: GoalResponseDto })
  async upsertGoal(@Request() req, @Body() createGoalDto: CreateGoalDto) {
    return this.goalsService.upsertGoal(req.user.userId, createGoalDto);
  }

  @Get()
  @ApiOperation({ summary: 'List goals' })
  @ApiResponse({ status: 200, type: GoalsPageDto })
  async listGoals(@Request() req, @Query() query: GoalQueryDto) {
    return this.goalsService.listGoals(req.user.userId, query);
  }

  @Get('current')
  @ApiOperation({ summary: 'Get current active goals' })
  @ApiResponse({ status: 200, type: [GoalResponseDto] })
  async getCurrentGoal(@Request() req) {
    return this.goalsService.getCurrentGoal(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a goal' })
  @ApiResponse({ status: 200, type: GoalResponseDto })
  @ApiResponse({ status: 404, description: 'Goal not found' })
  async getGoal(@Request() req, @Param('id') id: string) {
    return this.goalsService.getGoal(req.user.userId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a goal' })
  @ApiBody({ type: CreateGoalDto })
  @ApiResponse({ status: 200, type: GoalResponseDto })
  async updateGoal(@Request() req, @Param('id') id: string, @Body() dto: CreateGoalDto) {
    return this.goalsService.updateGoal(req.user.userId, id, dto);
  }

  @Patch(':id/progress')
  @ApiOperation({ summary: 'Update goal progress' })
  @ApiBody({ type: GoalProgressInputDto })
  @ApiResponse({ status: 200, type: GoalResponseDto })
  async updateProgress(@Request() req, @Param('id') id: string, @Body() dto: GoalProgressInputDto) {
    return this.goalsService.updateProgress(req.user.userId, id, dto.currentValue);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a goal' })
  @ApiResponse({ status: 200, description: 'Goal deleted' })
  async deleteGoal(@Request() req, @Param('id') id: string) {
    await this.goalsService.deleteGoal(req.user.userId, id);
    return { message: 'Goal deleted successfully' };
  }
}
