import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, ValidateIf } from 'class-validator';

export class CreateThreadDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() title?: string;
}

export class CreateMessageDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() threadId?: string;
  @ApiPropertyOptional() @ValidateIf((dto: CreateMessageDto) => dto.text === undefined && dto.message === undefined) @IsString() @IsNotEmpty() content?: string;
  @ApiPropertyOptional() @ValidateIf((dto: CreateMessageDto) => dto.content === undefined && dto.message === undefined) @IsString() @IsNotEmpty() text?: string;
  @ApiPropertyOptional() @ValidateIf((dto: CreateMessageDto) => dto.content === undefined && dto.text === undefined) @IsString() @IsNotEmpty() message?: string;
}
