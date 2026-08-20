import { MapPin, Paperclip, Pencil, Trash2 } from 'lucide-react';
import { Task } from '@/types';
import { WeatherBadge } from './WeatherBadge';

const statusStyles: Record<Task['status'], string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  DONE: 'bg-green-100 text-green-700',
};

const priorityStyles: Record<Task['priority'], string> = {
  LOW: 'bg-gray-100 text-gray-600',
  MEDIUM: 'bg-orange-100 text-orange-700',
  HIGH: 'bg-red-100 text-red-700',
};

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export function TaskCard({ task, onEdit, onDelete }: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="text-lg font-semibold text-gray-800">{task.title}</h3>
        <div className="flex shrink-0 gap-1">
          <button
            onClick={() => onEdit(task)}
            className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Edit task"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(task._id)}
            className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
            aria-label="Delete task"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {task.description && (
        <p className="mb-4 line-clamp-2 text-sm text-gray-600">{task.description}</p>
      )}

      <div className="mb-3 flex flex-wrap gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[task.status]}`}>
          {task.status.replace('_', ' ')}
        </span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${priorityStyles[task.priority]}`}>
          {task.priority}
        </span>
        {task.dueDate && (
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">
            Due {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-gray-500">
        {task.location && (
          <div className="flex items-center gap-1 rounded bg-gray-100 px-2.5 py-1">
            <MapPin className="h-3.5 w-3.5 text-red-500" />
            <span>{task.location}</span>
          </div>
        )}

        <WeatherBadge weather={task.weather} />

        {task.fileUrl && (
          <a
            href={task.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded bg-indigo-50 px-2.5 py-1 text-indigo-600 hover:underline"
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>Attachment</span>
          </a>
        )}
      </div>
    </div>
  );
}
