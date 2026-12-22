import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HomeResponseDto } from '../dto/home.dto';
import { HomeService } from '../service/home.service';

@ApiTags('Home')
@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @ApiOperation({ summary: 'Get dashboard data' })
  @ApiResponse({
    status: 200,
    description: 'Featured products, popular categories, and banner images',
    type: HomeResponseDto,
  })
  @Get()
  getHome(): Promise<HomeResponseDto> {
    return this.homeService.getHome();
  }
}
