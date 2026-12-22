import {
  Body, Controller, Delete, Get, Param, Patch, Post, Put, Request, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoteInputDto, NoteResponseDto } from '../dto/notes.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { NotesService } from '../service/notes.service';

type AuthenticatedRequest = { user: { userId: string } };

@ApiTags('Notes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all notes, including soft-deleted notes' })
  @ApiResponse({ status: 200, type: [NoteResponseDto] })
  findAll(@Request() req: AuthenticatedRequest) {
    return this.notesService.findNotes(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a note' })
  @ApiResponse({ status: 200, type: NoteResponseDto })
  @ApiResponse({ status: 404, description: 'Note not found' })
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.notesService.findNote(req.user.userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a note' })
  @ApiBody({ type: NoteInputDto })
  @ApiResponse({ status: 201, type: NoteResponseDto })
  create(@Body() dto: NoteInputDto, @Request() req: AuthenticatedRequest) {
    return this.notesService.createNote(req.user.userId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a note' })
  @ApiBody({ type: NoteInputDto })
  @ApiResponse({ status: 200, type: NoteResponseDto })
  update(@Param('id') id: string, @Body() dto: NoteInputDto, @Request() req: AuthenticatedRequest) {
    return this.notesService.updateNote(req.user.userId, id, dto, true);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Partially update a note' })
  @ApiBody({ type: NoteInputDto })
  @ApiResponse({ status: 200, type: NoteResponseDto })
  patch(@Param('id') id: string, @Body() dto: NoteInputDto, @Request() req: AuthenticatedRequest) {
    return this.notesService.updateNote(req.user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Permanently delete a note' })
  @ApiResponse({ status: 200, description: 'Note deleted' })
  async remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    await this.notesService.deleteNote(req.user.userId, id);
    return { message: 'Note deleted successfully' };
  }
}
