import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Goal, GoalDocument } from '../schema/goal.schema';
import { FinishedExercise, FinishedExerciseDocument } from '../schema/exercise.schema';
import { CreateGoalDto, GoalProgressDto, GoalQueryDto, GoalResponseDto, GoalsPageDto } from '../dto/goal.dto';

const SORT_FIELDS = new Set(['createdAt', 'updatedAt', 'startDate', 'targetDate', 'title', 'status', 'type', 'targetValue', 'currentValue']);

@Injectable()
export class GoalsService {
  constructor(
    @InjectModel(Goal.name) private goalModel: Model<GoalDocument>,
    @InjectModel(FinishedExercise.name) private finishedExerciseModel: Model<FinishedExerciseDocument>,
  ) {}

  private getWeekStart(date = new Date()): Date {
    const d = new Date(date);
    d.setDate(d.getDate() - d.getDay());
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private getWeekEnd(start: Date): Date {
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return end;
  }

  private isLegacy(dto: CreateGoalDto): boolean {
    return dto.targetSessions !== undefined || dto.targetCalories !== undefined || dto.targetMinutes !== undefined;
  }

  async upsertGoal(userId: string, dto: CreateGoalDto): Promise<GoalResponseDto> {
    const now = new Date();
    const weekStart = this.getWeekStart(now);
    if (this.isLegacy(dto) || Object.keys(dto).length === 0) {
      const goal = await this.goalModel.findOneAndUpdate(
        { userId: new Types.ObjectId(userId), weekStart, type: { $exists: false } },
        { $set: {
          userId: new Types.ObjectId(userId), weekStart,
          targetSessions: dto.targetSessions ?? null,
          targetCalories: dto.targetCalories ?? null,
          targetMinutes: dto.targetMinutes ?? null,
        } },
        { new: true, upsert: true },
      ).exec();
      return this.toLegacyGoal(goal, userId);
    }

    const fields = this.goalFields(dto);
    const goal = new this.goalModel({
      userId: new Types.ObjectId(userId),
      weekStart,
      type: 'custom',
      title: 'Untitled Goal',
      targetValue: 1,
      currentValue: 0,
      unit: dto.type === 'workout_frequency' ? 'workouts' : dto.type && dto.type !== 'custom' ? dto.type : 'units',
      startDate: weekStart,
      targetDate: new Date(this.getWeekEnd(weekStart).getTime() - 1),
      status: 'active',
      ...fields,
    });
    return this.toGoal(await goal.save());
  }

  async getCurrentGoal(userId: string): Promise<GoalResponseDto[]> {
    const now = new Date();
    const weekStart = this.getWeekStart(now);
    const goals = await this.goalModel.find({
      userId: new Types.ObjectId(userId),
      $or: [
        { status: 'active', startDate: { $lte: now }, targetDate: { $gte: now } },
        { type: { $exists: false }, status: { $exists: false }, weekStart },
      ],
    }).sort({ createdAt: -1 }).exec();
    return Promise.all(goals.map((goal) => goal.type ? this.toGoal(goal) : this.toLegacyGoal(goal, userId)));
  }

  async listGoals(userId: string, query: GoalQueryDto): Promise<GoalsPageDto> {
    const page = query.page ?? 0;
    const size = query.limit ?? query.size ?? 20;
    const sort = this.sort(query.sort);
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.type) filter.$or = [
      { type: query.type },
      { type: { $exists: false }, ...(query.type === 'workout_frequency' ? { targetSessions: { $ne: null } } :
        query.type === 'calories' ? { targetSessions: null, targetCalories: { $ne: null } } :
          query.type === 'custom' ? { targetSessions: null, targetCalories: null } : { _id: null }) },
    ];
    if (query.status) {
      if (query.status === 'active') filter.$and = [{ $or: [{ status: 'active' }, { type: { $exists: false } }] }];
      else filter.status = query.status;
    }
    const [goals, total] = await Promise.all([
      this.goalModel.find(filter).sort(sort).skip(page * size).limit(size).exec(),
      this.goalModel.countDocuments(filter).exec(),
    ]);
    const content = await Promise.all(goals.map((goal) => goal.type ? this.toGoal(goal) : this.toLegacyGoal(goal, userId)));
    const totalPages = Math.ceil(total / size);
    const sortInfo = { sorted: Boolean(query.sort), empty: !query.sort, unsorted: !query.sort };
    return {
      content, pageable: { pageNumber: page, pageSize: size, offset: page * size, paged: true, unpaged: false, sort: sortInfo },
      last: page >= totalPages - 1, totalElements: total, totalPages, size, number: page, sort: sortInfo,
      first: page === 0, numberOfElements: content.length, empty: content.length === 0,
    };
  }

  async getGoal(userId: string, id: string): Promise<GoalResponseDto> {
    const goal = await this.findGoal(userId, id);
    return goal.type ? this.toGoal(goal) : this.toLegacyGoal(goal, userId);
  }

  async updateGoal(userId: string, id: string, dto: CreateGoalDto): Promise<GoalResponseDto> {
    const goal = await this.findGoal(userId, id);
    if (this.isLegacy(dto)) {
      if (dto.targetSessions !== undefined) goal.targetSessions = dto.targetSessions;
      if (dto.targetCalories !== undefined) goal.targetCalories = dto.targetCalories;
      if (dto.targetMinutes !== undefined) goal.targetMinutes = dto.targetMinutes;
    } else if (!goal.type) {
      const fields = this.goalFields(dto);
      const modern = this.modernize(goal);
      if (fields.currentValue === undefined) modern.currentValue = (await this.toLegacyGoal(goal, userId)).currentValue;
      Object.assign(goal, modern, fields);
    } else {
      Object.assign(goal, this.goalFields(dto));
    }
    const saved = await goal.save();
    return saved.type ? this.toGoal(saved) : this.toLegacyGoal(saved, userId);
  }

  async updateProgress(userId: string, id: string, currentValue: number): Promise<GoalResponseDto> {
    const goal = await this.findGoal(userId, id);
    if (!goal.type) Object.assign(goal, this.modernize(goal));
    goal.currentValue = currentValue;
    const saved = await goal.save();
    return this.toGoal(saved);
  }

  async deleteGoal(userId: string, id: string): Promise<void> {
    const goal = await this.findGoal(userId, id);
    await goal.deleteOne();
  }

  private async findGoal(userId: string, id: string): Promise<GoalDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Goal not found');
    const goal = await this.goalModel.findOne({ _id: id, userId: new Types.ObjectId(userId) }).exec();
    if (!goal) throw new NotFoundException('Goal not found');
    return goal;
  }

  private goalFields(dto: CreateGoalDto): Partial<Goal> {
    const fields: Partial<Goal> = {};
    if (dto.type !== undefined) fields.type = dto.type;
    if (dto.title !== undefined) fields.title = dto.title;
    if (dto.description !== undefined) fields.description = dto.description;
    if (dto.targetValue !== undefined) fields.targetValue = dto.targetValue;
    if (dto.currentValue !== undefined) fields.currentValue = dto.currentValue;
    if (dto.unit !== undefined) fields.unit = dto.unit;
    if (dto.startDate !== undefined) fields.startDate = new Date(dto.startDate);
    if (dto.targetDate !== undefined) fields.targetDate = new Date(dto.targetDate);
    if (dto.status !== undefined) fields.status = dto.status;
    return fields;
  }

  private sort(value?: string): Record<string, 1 | -1> {
    if (!value) return { createdAt: -1 };
    const sort: Record<string, 1 | -1> = {};
    const parts = value.split(',');
    for (let index = 0; index < parts.length; index++) {
      const [name, inlineDirection] = parts[index].split(':');
      const direction = inlineDirection || (parts[index + 1] === 'asc' || parts[index + 1] === 'desc' ? parts[++index] : 'asc');
      if (!SORT_FIELDS.has(name) || (direction !== 'asc' && direction !== 'desc')) throw new BadRequestException('Invalid goal sort');
      sort[name] = direction === 'desc' ? -1 : 1;
    }
    if (Object.keys(sort).length === 0) throw new BadRequestException('Invalid goal sort');
    return sort;
  }

  private modernize(goal: GoalDocument): Partial<Goal> {
    const base = this.toGoal(goal);
    return {
      type: base.type, title: base.title, targetValue: base.targetValue, currentValue: base.currentValue,
      unit: base.unit, startDate: new Date(base.startDate), targetDate: new Date(base.targetDate), status: base.status,
    };
  }

  private toGoal(goal: GoalDocument): GoalResponseDto {
    const weekStart = goal.weekStart || this.getWeekStart();
    const targetDate = goal.targetDate || new Date(this.getWeekEnd(weekStart).getTime() - 1);
    const target = goal.targetSessions ?? goal.targetCalories ?? goal.targetMinutes;
    const type = goal.type || (goal.targetSessions != null ? 'workout_frequency' : goal.targetCalories != null ? 'calories' : 'custom');
    return {
      id: goal._id.toString(),
      type,
      title: goal.title || (goal.targetSessions != null ? 'Weekly Workouts' : goal.targetCalories != null ? 'Weekly Calories' : goal.targetMinutes != null ? 'Weekly Exercise Minutes' : 'Untitled Goal'),
      ...(goal.description !== undefined ? { description: goal.description } : {}),
      targetValue: goal.targetValue ?? target ?? 1,
      currentValue: goal.currentValue ?? 0,
      unit: goal.unit || (type === 'workout_frequency' ? 'workouts' : type === 'calories' ? 'calories' : 'minutes'),
      startDate: (goal.startDate || weekStart).toISOString(),
      targetDate: targetDate.toISOString(),
      status: goal.status || 'active',
      ...(goal.createdAt ? { createdAt: goal.createdAt.toISOString() } : {}),
      ...(goal.updatedAt ? { updatedAt: goal.updatedAt.toISOString() } : {}),
    };
  }

  private async toLegacyGoal(goal: GoalDocument, userId: string): Promise<GoalProgressDto> {
    const start = goal.weekStart || this.getWeekStart();
    const end = this.getWeekEnd(start);
    const exercises = await this.finishedExerciseModel.find({
      userId: new Types.ObjectId(userId), date: { $gte: start, $lt: end }, state: 'completed',
    }).exec();
    const progress = {
      sessions: exercises.length,
      calories: exercises.reduce((sum, exercise) => sum + (exercise.calories || 0), 0),
      minutes: exercises.reduce((sum, exercise) => sum + (exercise.duration || 0), 0),
    };
    const base = this.toGoal(goal);
    if (base.type === 'workout_frequency') base.currentValue = progress.sessions;
    else if (base.type === 'calories') base.currentValue = progress.calories;
    else base.currentValue = progress.minutes;
    return {
      ...base, userId: goal.userId.toString(), weekStart: start,
      targetSessions: goal.targetSessions ?? null, targetCalories: goal.targetCalories ?? null,
      targetMinutes: goal.targetMinutes ?? null, progress,
    };
  }
}
