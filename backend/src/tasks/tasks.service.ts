import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Task, TaskDocument, TaskStatus } from './schemas/task.schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { EmailService } from '../common/email/email.service';
import { WeatherService } from '../common/weather/weather.service';
import { UploadService } from '../common/upload/upload.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private taskModel: Model<TaskDocument>,
    private emailService: EmailService,
    private weatherService: WeatherService,
    private uploadService: UploadService,
  ) {}

  async findAll(userId: string, query: QueryTaskDto) {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      search,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const filter: FilterQuery<TaskDocument> = { user: new Types.ObjectId(userId) };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (startDate || endDate) {
      filter.dueDate = {};
      if (startDate) filter.dueDate.$gte = new Date(startDate);
      if (endDate) filter.dueDate.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;
    const sort: Record<string, 1 | -1> = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [data, total] = await Promise.all([
      this.taskModel.find(filter).sort(sort).skip(skip).limit(limit),
      this.taskModel.countDocuments(filter),
    ]);

    // Attach live weather for each task with a location (best-effort, non-blocking failures)
    const dataWithWeather = await Promise.all(
      data.map(async (task) => ({
        ...task.toObject(),
        weather: task.location
          ? await this.weatherService.getWeatherByCity(task.location)
          : null,
      })),
    );

    return {
      data: dataWithWeather,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.max(Math.ceil(total / limit), 1),
      },
    };
  }

  async findOne(userId: string, id: string) {
    const task = await this.getOwnedTaskOrThrow(userId, id);
    const weather = task.location
      ? await this.weatherService.getWeatherByCity(task.location)
      : null;
    return { ...task.toObject(), weather };
  }

  async create(
    userId: string,
    user: UserDocument,
    dto: CreateTaskDto,
    file?: Express.Multer.File,
  ) {
    let fileUrl: string | undefined;
    if (file) {
      fileUrl = await this.uploadService.uploadBuffer(file);
    }

    const task = await this.taskModel.create({
      ...dto,
      user: new Types.ObjectId(userId),
      fileUrl,
    });

    // Fire-and-forget confirmation email; failures are logged, never block the response
    void this.emailService.sendTaskCreatedEmail(user.email, task.title);

    const weather = task.location
      ? await this.weatherService.getWeatherByCity(task.location)
      : null;

    return { ...task.toObject(), weather };
  }

  async update(
    userId: string,
    user: UserDocument,
    id: string,
    dto: UpdateTaskDto,
    file?: Express.Multer.File,
  ) {
    const task = await this.getOwnedTaskOrThrow(userId, id);
    const wasNotDone = task.status !== TaskStatus.DONE;

    if (file) {
      task.fileUrl = await this.uploadService.uploadBuffer(file);
    }

    Object.assign(task, dto);
    await task.save();

    if (wasNotDone && task.status === TaskStatus.DONE) {
      void this.emailService.sendTaskCompletedEmail(user.email, task.title);
    }

    const weather = task.location
      ? await this.weatherService.getWeatherByCity(task.location)
      : null;

    return { ...task.toObject(), weather };
  }

  async remove(userId: string, id: string) {
    const task = await this.getOwnedTaskOrThrow(userId, id);
    await task.deleteOne();
    return { id };
  }

  private async getOwnedTaskOrThrow(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Task not found');
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    if (task.user.toString() !== userId) {
      throw new ForbiddenException('You do not have access to this task');
    }
    return task;
  }
}
