import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Task, TaskSchema } from './schemas/task.schema';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { EmailModule } from '../common/email/email.module';
import { WeatherModule } from '../common/weather/weather.module';
import { UploadModule } from '../common/upload/upload.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Task.name, schema: TaskSchema }]),
    EmailModule,
    WeatherModule,
    UploadModule,
    UsersModule, // for JwtStrategy dependency resolution
  ],
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
