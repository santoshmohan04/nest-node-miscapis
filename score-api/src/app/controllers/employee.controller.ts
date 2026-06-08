import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { EmployeeService } from '../service/employee.service';
import { Employee } from '../schema/employee.schema';
import { PaginationQueryDto, PaginatedResponseDto } from '../dto/pagination-query.dto';

@ApiTags('Employees')
@Controller('employees')
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Post()
  create(@Body() data: Partial<Employee>) {
    return this.employeeService.create(data);
  }

  @Get()
  findAll(@Query() paginationQuery: PaginationQueryDto): Promise<PaginatedResponseDto<Employee>> {
    return this.employeeService.findAll(paginationQuery);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.employeeService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Employee>) {
    return this.employeeService.update(id, data);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.employeeService.delete(id);
  }
}
