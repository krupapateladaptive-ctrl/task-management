import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import { UserDocument } from '../users/schemas/user.schema';

@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Get()
  findAll(@Req() req: { user: UserDocument }, @Query() query: QueryTaskDto) {
    return this.tasksService.findAll(req.user._id.toString(), query);
  }

  @Get(':id')
  findOne(@Req() req: { user: UserDocument }, @Param('id') id: string) {
    return this.tasksService.findOne(req.user._id.toString(), id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  create(
    @Req() req: { user: UserDocument },
    @Body() dto: CreateTaskDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.tasksService.create(req.user._id.toString(), req.user, dto, file);
  }

  @Put(':id')
  @UseInterceptors(FileInterceptor('file'))
  update(
    @Req() req: { user: UserDocument },
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.tasksService.update(req.user._id.toString(), req.user, id, dto, file);
  }

  @Delete(':id')
  remove(@Req() req: { user: UserDocument }, @Param('id') id: string) {
    return this.tasksService.remove(req.user._id.toString(), id);
  }
}
