import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BookmarksController, ProjectsController, TasksController } from './controllers/workspace.controller';
import { Bookmark, BookmarkSchema, Project, ProjectSchema, Task, TaskSchema } from './schema/workspace.schema';
import { WorkspaceService } from './service/workspace.service';
import { AuthModule } from './auth.module';

@Module({
  imports: [MongooseModule.forFeature([{ name: Project.name, schema: ProjectSchema }, { name: Task.name, schema: TaskSchema }, { name: Bookmark.name, schema: BookmarkSchema }]), AuthModule],
  controllers: [ProjectsController, TasksController, BookmarksController],
  providers: [WorkspaceService],
})
export class WorkspaceModule {}
