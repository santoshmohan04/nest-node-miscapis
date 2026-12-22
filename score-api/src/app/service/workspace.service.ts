import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BookmarkInputDto, ProjectInputDto, TaskInputDto } from '../dto/workspace.dto';
import { Bookmark, BookmarkDocument, Project, ProjectDocument, Task, TaskDocument } from '../schema/workspace.schema';

type Resource = ProjectDocument | TaskDocument | BookmarkDocument;

@Injectable()
export class WorkspaceService {
  constructor(
    @InjectModel(Project.name) private readonly projects: Model<ProjectDocument>,
    @InjectModel(Task.name) private readonly tasks: Model<TaskDocument>,
    @InjectModel(Bookmark.name) private readonly bookmarks: Model<BookmarkDocument>,
  ) {}

  async listProjects(userId: string) {
    return (await this.projects.find({ userId }).sort({ createdAt: -1 }).exec()).map((row) => this.output(row));
  }

  async getProject(userId: string, id: string) {
    const row = await this.projects.findOne({ _id: id, userId }).exec();
    if (!row) throw new NotFoundException('Project not found');
    return row;
  }

  async createProject(userId: string, dto: ProjectInputDto) {
    if (!dto.name && !dto.title) throw new BadRequestException('Project name is required');
    const { id, ...fields } = dto;
    return this.save(new this.projects({ ...fields, userId, ...(id ? { _id: id } : {}) }));
  }

  async updateProject(userId: string, id: string, dto: ProjectInputDto) {
    const row = await this.getProject(userId, id);
    const { id: ignored, ...fields } = dto;
    Object.assign(row, fields);
    return this.save(row);
  }

  async deleteProject(userId: string, id: string) {
    await this.getProject(userId, id);
    await this.tasks.deleteMany({ userId, projectId: id }).exec();
    await this.projects.deleteOne({ _id: id, userId }).exec();
  }

  async listTasks(userId: string, projectId?: string) {
    if (projectId) await this.getProject(userId, projectId);
    return (await this.tasks.find({ userId, ...(projectId ? { projectId } : {}) }).sort({ createdAt: -1 }).exec()).map((row) => this.output(row));
  }

  async getTask(userId: string, id: string, projectId?: string) {
    if (projectId) await this.getProject(userId, projectId);
    const row = await this.tasks.findOne({ _id: id, userId, ...(projectId ? { projectId } : {}) }).exec();
    if (!row) throw new NotFoundException('Task not found');
    return row;
  }

  async createTask(userId: string, dto: TaskInputDto, projectId?: string) {
    if (projectId && dto.projectId && projectId !== dto.projectId) throw new BadRequestException('Project ID does not match');
    const target = projectId || dto.projectId;
    if (!target) throw new BadRequestException('Project ID is required');
    if (!dto.title && !dto.name) throw new BadRequestException('Task title is required');
    await this.getProject(userId, target);
    const { id, ...fields } = dto;
    return this.save(new this.tasks({ ...fields, projectId: target, userId, ...(id ? { _id: id } : {}) }));
  }

  async updateTask(userId: string, id: string, dto: TaskInputDto, projectId?: string) {
    const row = await this.getTask(userId, id, projectId);
    if (projectId && dto.projectId && projectId !== dto.projectId) throw new BadRequestException('Project ID does not match');
    if (dto.projectId && dto.projectId !== row.projectId) await this.getProject(userId, dto.projectId);
    const { id: ignored, ...fields } = dto;
    Object.assign(row, fields);
    return this.save(row);
  }

  async deleteTask(userId: string, id: string, projectId?: string) {
    await this.getTask(userId, id, projectId);
    await this.tasks.deleteOne({ _id: id, userId, ...(projectId ? { projectId } : {}) }).exec();
  }

  async listBookmarks(userId: string) {
    return (await this.bookmarks.find({ userId }).sort({ createdAt: -1 }).exec()).map((row) => this.output(row));
  }

  async getBookmark(userId: string, id: string) {
    const row = await this.bookmarks.findOne({ _id: id, userId }).exec();
    if (!row) throw new NotFoundException('Bookmark not found');
    return row;
  }

  async createBookmark(userId: string, dto: BookmarkInputDto) {
    if (!dto.url) throw new BadRequestException('Bookmark URL is required');
    const { id, ...fields } = dto;
    return this.save(new this.bookmarks({ ...fields, userId, ...(id ? { _id: id } : {}) }));
  }

  async updateBookmark(userId: string, id: string, dto: BookmarkInputDto) {
    const row = await this.getBookmark(userId, id);
    const { id: ignored, ...fields } = dto;
    Object.assign(row, fields);
    return this.save(row);
  }

  async deleteBookmark(userId: string, id: string) {
    await this.getBookmark(userId, id);
    await this.bookmarks.deleteOne({ _id: id, userId }).exec();
  }

  private async save(row: ProjectDocument | TaskDocument | BookmarkDocument) {
    try {
      return this.output(await row.save());
    } catch (error) {
      if (error?.code === 11000) throw new ConflictException('ID already exists');
      throw error;
    }
  }

  projectOutput(row: Resource) {
    const { _id, userId: ignored, ...fields } = row.toObject();
    return { id: _id.toString(), ...fields };
  }

  private output(row: Resource) {
    return this.projectOutput(row);
  }
}
