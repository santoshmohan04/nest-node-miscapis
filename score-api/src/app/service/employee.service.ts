import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Employee, EmployeeDocument } from '../schema/employee.schema';
import { PaginationQueryDto, PaginatedResponseDto } from '../dto/pagination-query.dto';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectModel(Employee.name) private readonly employeeModel: Model<EmployeeDocument>,
  ) {}

  async create(data: Partial<Employee>): Promise<Employee> {
    const newEmployee = new this.employeeModel(data);
    return newEmployee.save();
  }

  async findAll(paginationQuery?: PaginationQueryDto): Promise<PaginatedResponseDto<Employee>> {
    const page = paginationQuery?.page ?? 1;
    const limit = paginationQuery?.limit ?? 20;
    const skip = (page - 1) * limit;

    const [data, totalItems] = await Promise.all([
      this.employeeModel.find().skip(skip).limit(limit).exec(),
      this.employeeModel.countDocuments().exec(),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return { data, page, totalPages, totalItems };
  }

  async findOne(id: string): Promise<Employee> {
    return this.employeeModel.findOne({ id }).exec(); // Search by custom "id"
  }

  async update(id: string, data: Partial<Employee>): Promise<Employee> {
    return this.employeeModel
      .findOneAndUpdate({ id }, data, { new: true })
      .exec();
  }

  async delete(id: string): Promise<Employee> {
    return this.employeeModel.findOneAndDelete({ id }).exec();
  }
}