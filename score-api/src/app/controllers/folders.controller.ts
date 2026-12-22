import { Body, Controller, Delete, Get, Param, Post, Put, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoteFolderInputDto, NoteFolderResponseDto } from '../dto/notes.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { NotesService } from '../service/notes.service';

type AuthenticatedRequest = { user: { userId: string } };

@ApiTags('Folders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('folders')
export class FoldersController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all note folders' })
  @ApiResponse({ status: 200, type: [NoteFolderResponseDto] })
  findAll(@Request() req: AuthenticatedRequest) {
    return this.notesService.findFolders(req.user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a note folder' })
  @ApiBody({ type: NoteFolderInputDto })
  @ApiResponse({ status: 201, type: NoteFolderResponseDto })
  create(@Body() dto: NoteFolderInputDto, @Request() req: AuthenticatedRequest) {
    return this.notesService.createFolder(req.user.userId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a note folder' })
  @ApiBody({ type: NoteFolderInputDto })
  @ApiResponse({ status: 200, type: NoteFolderResponseDto })
  update(@Param('id') id: string, @Body() dto: NoteFolderInputDto, @Request() req: AuthenticatedRequest) {
    return this.notesService.updateFolder(req.user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a folder and move its notes to no folder' })
  @ApiResponse({ status: 200, description: 'Folder deleted' })
  async remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    await this.notesService.deleteFolder(req.user.userId, id);
    return { message: 'Folder deleted successfully' };
  }
}
