import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BookmarkInputDto, ProjectInputDto, TaskInputDto } from '../dto/workspace.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { WorkspaceService } from '../service/workspace.service';

type AuthRequest = { user: { userId: string } };

@ApiTags('Projects')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly service: WorkspaceService) {}
  @Get() list(@Request() req: AuthRequest) { return this.service.listProjects(req.user.userId); }
  @Post() create(@Request() req: AuthRequest, @Body() dto: ProjectInputDto) { return this.service.createProject(req.user.userId, dto); }
  @Get(':id') async get(@Request() req: AuthRequest, @Param('id') id: string) { return this.service.projectOutput(await this.service.getProject(req.user.userId, id)); }
  @Put(':id') update(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: ProjectInputDto) { return this.service.updateProject(req.user.userId, id, dto); }
  @Patch(':id') patch(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: ProjectInputDto) { return this.service.updateProject(req.user.userId, id, dto); }
  @Delete(':id') async delete(@Request() req: AuthRequest, @Param('id') id: string) { await this.service.deleteProject(req.user.userId, id); return { message: 'Project deleted successfully' }; }
  @Get(':id/tasks') tasks(@Request() req: AuthRequest, @Param('id') id: string) { return this.service.listTasks(req.user.userId, id); }
  @Post(':id/tasks') createTask(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: TaskInputDto) { return this.service.createTask(req.user.userId, dto, id); }
  @Get(':id/tasks/:taskId') async getTask(@Request() req: AuthRequest, @Param('id') id: string, @Param('taskId') taskId: string) { return this.service.projectOutput(await this.service.getTask(req.user.userId, taskId, id)); }
  @Put(':id/tasks/:taskId') updateTask(@Request() req: AuthRequest, @Param('id') id: string, @Param('taskId') taskId: string, @Body() dto: TaskInputDto) { return this.service.updateTask(req.user.userId, taskId, dto, id); }
  @Patch(':id/tasks/:taskId') patchTask(@Request() req: AuthRequest, @Param('id') id: string, @Param('taskId') taskId: string, @Body() dto: TaskInputDto) { return this.service.updateTask(req.user.userId, taskId, dto, id); }
  @Delete(':id/tasks/:taskId') async deleteTask(@Request() req: AuthRequest, @Param('id') id: string, @Param('taskId') taskId: string) { await this.service.deleteTask(req.user.userId, taskId, id); return { message: 'Task deleted successfully' }; }
}

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly service: WorkspaceService) {}
  @Get() list(@Request() req: AuthRequest, @Query('projectId') projectId?: string) { return this.service.listTasks(req.user.userId, projectId); }
  @Post() create(@Request() req: AuthRequest, @Body() dto: TaskInputDto) { return this.service.createTask(req.user.userId, dto); }
  @Get(':id') async get(@Request() req: AuthRequest, @Param('id') id: string) { return this.service.projectOutput(await this.service.getTask(req.user.userId, id)); }
  @Put(':id') update(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: TaskInputDto) { return this.service.updateTask(req.user.userId, id, dto); }
  @Patch(':id') patch(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: TaskInputDto) { return this.service.updateTask(req.user.userId, id, dto); }
  @Delete(':id') async delete(@Request() req: AuthRequest, @Param('id') id: string) { await this.service.deleteTask(req.user.userId, id); return { message: 'Task deleted successfully' }; }
}

@ApiTags('Bookmarks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bookmarks')
export class BookmarksController {
  constructor(private readonly service: WorkspaceService) {}
  @Get() list(@Request() req: AuthRequest) { return this.service.listBookmarks(req.user.userId); }
  @Post() create(@Request() req: AuthRequest, @Body() dto: BookmarkInputDto) { return this.service.createBookmark(req.user.userId, dto); }
  @Get(':id') async get(@Request() req: AuthRequest, @Param('id') id: string) { return this.service.projectOutput(await this.service.getBookmark(req.user.userId, id)); }
  @Put(':id') update(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: BookmarkInputDto) { return this.service.updateBookmark(req.user.userId, id, dto); }
  @Patch(':id') patch(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: BookmarkInputDto) { return this.service.updateBookmark(req.user.userId, id, dto); }
  @Delete(':id') async delete(@Request() req: AuthRequest, @Param('id') id: string) { await this.service.deleteBookmark(req.user.userId, id); return { message: 'Bookmark deleted successfully' }; }
}
