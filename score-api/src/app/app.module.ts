import { Module, ValidationPipe } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GamesController } from './controllers/games.controller';
import { EmployeeModule } from './employee.module';
import { AuthModule } from './auth.module';
import { ThreadsModule } from './threads.module';
import { MessagesModule } from './messages.module';
import { BotModule } from './bot.module';
import { ExercisesModule } from './exercises.module';
import { WorkoutPlansModule } from './workout-plans.module';
import { ProductModule } from './product.module';
import { CartModule } from './cart.module';
import { OrderModule } from './order.module';
import { AddressModule } from './address.module';
import { RecipesModule } from './recipes.module';
import { FavoritesModule } from './favorites.module';
import { RatingsModule } from './ratings.module';
import { CommentsModule } from './comments.module';
import { UploadsModule } from './uploads.module';
import { ShoppingListModule } from './shopping-list.module';
import { RecipeCategoriesModule } from './recipe-categories.module';
import { GoalsModule } from './goals.module';
import { MealsModule } from './meals.module';
import { HomeModule } from './home.module';
import { NotesModule } from './notes.module';
import { WorkspaceModule } from './workspace.module';

type EnvConfig = {
  MONGODB_URI: string;
  MONGODB_ESTORE_URI: string;
  MONGODB_RECIPES_URI: string;
  MONGODB_MEALS_URI: string;
  JWT_SECRET: string;
  JWT_EXPIRATION: string;
  PORT?: string;
  MAX_FILE_SIZE?: string;
};

const validateEnv = (config: Record<string, unknown>): EnvConfig => {
  const requiredVars = [
    'MONGODB_URI',
    'MONGODB_ESTORE_URI',
    'MONGODB_RECIPES_URI',
    'MONGODB_MEALS_URI',
    'JWT_SECRET',
    'JWT_EXPIRATION',
  ] as const;

  for (const key of requiredVars) {
    const value = config[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  const maybePort = config.PORT;
  if (maybePort !== undefined && Number.isNaN(Number(maybePort))) {
    throw new Error('PORT must be a number');
  }

  const maybeMaxFileSize = config.MAX_FILE_SIZE;
  if (maybeMaxFileSize !== undefined && Number.isNaN(Number(maybeMaxFileSize))) {
    throw new Error('MAX_FILE_SIZE must be a number');
  }

  return config as EnvConfig;
};

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    // Default connection for 'test' database (existing functionality)
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),
    // Named connection for 'estore' database (e-commerce functionality)
    MongooseModule.forRootAsync({
      connectionName: 'estore',
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_ESTORE_URI'),
      }),
      inject: [ConfigService],
    }),
    // Named connection for 'recipes' database (recipes functionality)
    MongooseModule.forRootAsync({
      connectionName: 'recipes',
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_RECIPES_URI'),
      }),
      inject: [ConfigService],
    }),
    // Named connection for 'meals' database (meals functionality)
    MongooseModule.forRootAsync({
      connectionName: 'meals',
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_MEALS_URI'),
      }),
      inject: [ConfigService],
    }),
    EmployeeModule,
    AuthModule,
    ThreadsModule,
    MessagesModule,
    BotModule,
    ExercisesModule,
    GoalsModule,
    WorkoutPlansModule,
    ProductModule,
    CartModule,
    OrderModule,
    AddressModule,
    RecipesModule,
    FavoritesModule,
    RatingsModule,
    CommentsModule,
    UploadsModule,
    ShoppingListModule,
    RecipeCategoriesModule,
    MealsModule,
    HomeModule,
    NotesModule,
    WorkspaceModule,
  ],
  controllers: [AppController, GamesController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    },
  ],
})
export class AppModule {}
