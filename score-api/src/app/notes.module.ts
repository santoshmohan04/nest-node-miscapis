import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FoldersController } from './controllers/folders.controller';
import { NotesController } from './controllers/notes.controller';
import { Note, NoteSchema } from './schema/note.schema';
import { NoteFolder, NoteFolderSchema } from './schema/note-folder.schema';
import { NotesService } from './service/notes.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Note.name, schema: NoteSchema },
      { name: NoteFolder.name, schema: NoteFolderSchema },
    ]),
  ],
  controllers: [NotesController, FoldersController],
  providers: [NotesService],
})
export class NotesModule {}
