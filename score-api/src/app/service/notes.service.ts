import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  NoteFolderInputDto, NoteFolderResponseDto, NoteInputDto, NoteResponseDto,
} from '../dto/notes.dto';
import { Note, NoteDocument } from '../schema/note.schema';
import { NoteFolder, NoteFolderDocument } from '../schema/note-folder.schema';

@Injectable()
export class NotesService {
  constructor(
    @InjectModel(Note.name) private readonly notes: Model<NoteDocument>,
    @InjectModel(NoteFolder.name) private readonly folders: Model<NoteFolderDocument>,
  ) {}

  async findNotes(userId: string): Promise<NoteResponseDto[]> {
    const notes = await this.notes.find({ userId }).sort({ updatedAt: -1 }).exec();
    return notes.map((note) => this.toNote(note));
  }

  async findNote(userId: string, id: string): Promise<NoteResponseDto> {
    return this.toNote(await this.getNote(userId, id));
  }

  async createNote(userId: string, dto: NoteInputDto): Promise<NoteResponseDto> {
    const note = new this.notes({
      ...this.noteFields(dto),
      userId,
      ...(dto.id !== undefined ? { _id: dto.id } : {}),
      ...(dto.createdAt !== undefined ? { createdAt: new Date(dto.createdAt) } : {}),
    });
    if (dto.deleted === true && dto.deletedAt === undefined) note.deletedAt = new Date();
    if (dto.deleted === false) note.deletedAt = null;
    try {
      return this.toNote(await note.save());
    } catch (error) {
      if (error?.code === 11000) throw new ConflictException('Note ID already exists');
      throw error;
    }
  }

  async updateNote(
    userId: string, id: string, dto: NoteInputDto, clearFolderOnEmpty = false,
  ): Promise<NoteResponseDto> {
    const note = await this.getNote(userId, id);
    const fields = this.noteFields(dto);
    if (clearFolderOnEmpty && Object.keys(dto).length === 0) {
      // The frontend serializes an undefined folderId as an empty PUT when moving to no folder.
      fields.folderId = null;
    }
    if (fields.deleted === true && fields.deletedAt === undefined) {
      if (!note.deleted || !note.deletedAt) fields.deletedAt = new Date();
    }
    if (fields.deleted === false) fields.deletedAt = null;
    Object.assign(note, fields);
    return this.toNote(await note.save());
  }

  async deleteNote(userId: string, id: string): Promise<void> {
    const note = await this.getNote(userId, id);
    await note.deleteOne();
  }

  async findFolders(userId: string): Promise<NoteFolderResponseDto[]> {
    const folders = await this.folders.find({ userId }).sort({ order: 1, createdAt: 1 }).exec();
    return folders.map((folder) => this.toFolder(folder));
  }

  async createFolder(userId: string, dto: NoteFolderInputDto): Promise<NoteFolderResponseDto> {
    const folder = new this.folders({
      ...this.folderFields(dto),
      userId,
      ...(dto.id !== undefined ? { _id: dto.id } : {}),
      ...(dto.createdAt !== undefined ? { createdAt: new Date(dto.createdAt) } : {}),
    });
    try {
      return this.toFolder(await folder.save());
    } catch (error) {
      if (error?.code === 11000) throw new ConflictException('Folder ID already exists');
      throw error;
    }
  }

  async updateFolder(userId: string, id: string, dto: NoteFolderInputDto): Promise<NoteFolderResponseDto> {
    const folder = await this.getFolder(userId, id);
    Object.assign(folder, this.folderFields(dto));
    return this.toFolder(await folder.save());
  }

  async deleteFolder(userId: string, id: string): Promise<void> {
    const folder = await this.getFolder(userId, id);
    await this.notes.updateMany({ userId, folderId: id }, { $unset: { folderId: 1 } }).exec();
    await folder.deleteOne();
  }

  private async getNote(userId: string, id: string): Promise<NoteDocument> {
    const note = await this.notes.findOne({ _id: id, userId }).exec();
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  private async getFolder(userId: string, id: string): Promise<NoteFolderDocument> {
    const folder = await this.folders.findOne({ _id: id, userId }).exec();
    if (!folder) throw new NotFoundException('Folder not found');
    return folder;
  }

  private noteFields(dto: NoteInputDto): Partial<Omit<Note, '_id' | 'userId' | 'createdAt' | 'updatedAt'>> {
    const fields: Partial<Omit<Note, '_id' | 'userId' | 'createdAt' | 'updatedAt'>> = {};
    if (dto.title !== undefined) fields.title = dto.title;
    if (dto.content !== undefined) fields.content = dto.content;
    if (dto.color !== undefined) fields.color = dto.color;
    if (dto.folderId !== undefined) fields.folderId = dto.folderId;
    if (dto.favorite !== undefined) fields.favorite = dto.favorite;
    if (dto.deleted !== undefined) fields.deleted = dto.deleted;
    if (dto.deletedAt !== undefined) fields.deletedAt = dto.deletedAt === null ? null : new Date(dto.deletedAt);
    if (dto.isChecklist !== undefined) fields.isChecklist = dto.isChecklist;
    if (dto.checklistItems !== undefined) fields.checklistItems = dto.checklistItems;
    return fields;
  }

  private folderFields(dto: NoteFolderInputDto): Partial<Pick<NoteFolder, 'name' | 'icon' | 'color' | 'order'>> {
    const fields: Partial<Pick<NoteFolder, 'name' | 'icon' | 'color' | 'order'>> = {};
    if (dto.name !== undefined) fields.name = dto.name;
    if (dto.icon !== undefined) fields.icon = dto.icon;
    if (dto.color !== undefined) fields.color = dto.color;
    if (dto.order !== undefined) fields.order = dto.order;
    return fields;
  }

  private toNote(note: Note): NoteResponseDto {
    return {
      id: note._id.toString(),
      title: note.title,
      content: note.content,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
      color: note.color,
      ...(note.folderId ? { folderId: note.folderId } : {}),
      favorite: note.favorite,
      deleted: note.deleted,
      deletedAt: note.deletedAt ? note.deletedAt.toISOString() : null,
      isChecklist: note.isChecklist,
      checklistItems: (note.checklistItems || []).map(({ id, text, checked, order }) => ({ id, text, checked, order })),
    };
  }

  private toFolder(folder: NoteFolder): NoteFolderResponseDto {
    return {
      id: folder._id.toString(),
      name: folder.name,
      icon: folder.icon,
      color: folder.color,
      order: folder.order,
      createdAt: folder.createdAt.toISOString(),
    };
  }
}
