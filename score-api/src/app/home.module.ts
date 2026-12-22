import { Module } from '@nestjs/common';
import { HomeController } from './controllers/home.controller';
import { ProductModule } from './product.module';
import { HomeService } from './service/home.service';

@Module({
  imports: [ProductModule],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
