import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { AddressService } from '../service/address.service';
import { CreateAddressDto, UpdateAddressDto, AddressResponseDto } from '../dto/address.dto';

@ApiTags('Addresses')
@ApiBearerAuth()
@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @ApiOperation({ summary: 'Create a new address' })
  @ApiBody({ type: CreateAddressDto })
  @ApiResponse({
    status: 201,
    description: 'Address created successfully',
    type: AddressResponseDto,
    example: {
      id: '507f1f77bcf86cd799439011',
      fullName: 'John Doe',
      phone: '+1234567890',
      addressLine1: '123 Main Street',
      city: 'New York',
      state: 'NY',
      pincode: '10001',
      country: 'United States',
      isDefault: true,
      createdAt: '2024-01-15T10:30:00Z',
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createAddress(
    @Request() req,
    @Body() createAddressDto: CreateAddressDto,
  ): Promise<AddressResponseDto> {
    return this.addressService.createAddress(req.user.userId, createAddressDto);
  }

  @ApiOperation({ summary: 'Get all user addresses' })
  @ApiResponse({
    status: 200,
    description: 'List of user addresses',
    type: [AddressResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get()
  @HttpCode(HttpStatus.OK)
  async getAddresses(@Request() req): Promise<AddressResponseDto[]> {
    return this.addressService.getAddresses(req.user.userId);
  }

  @ApiOperation({ summary: 'Get address by ID' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiResponse({
    status: 200,
    description: 'Address details',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getAddressById(
    @Request() req,
    @Param('id') id: string,
  ): Promise<AddressResponseDto> {
    return this.addressService.getAddressById(req.user.userId, id);
  }

  @ApiOperation({ summary: 'Update address by ID' })
  @ApiParam({ name: 'id', description: 'Address ID' })
  @ApiBody({ type: UpdateAddressDto })
  @ApiResponse({
    status: 200,
    description: 'Address updated successfully',
    type: AddressResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async updateAddress(
    @Request() req,
    @Param('id') id: string,
    @Body() updateAddressDto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    return this.addressService.updateAddress(req.user.userId, id, updateAddressDto);
  }

  @ApiOperation({ summary: 'Delete address by ID' })
  @ApiParam({ name: 'id', description: 'Address ID to delete' })
  @ApiResponse({
    status: 200,
    description: 'Address deleted successfully',
    example: { message: 'Address deleted' },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteAddress(
    @Request() req,
    @Param('id') id: string,
  ): Promise<{ message: string }> {
    return this.addressService.deleteAddress(req.user.userId, id);
  }
}
