'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Navbar } from '@/components/Navbar';
import { FilterBar } from '@/components/FilterBar';
import { Pagination } from '@/components/Pagination';
import { TaskCard } from '@/components/TaskCard';
import { TaskFormModal, TaskFormValues } from '@/components/TaskFormModal';
import api from '@/lib/api';
import { PaginatedTasks, Task, TaskFilters } from '@/types';
import { ClipboardList } from 'lucide-react';

const DEFAULT_FILTERS: TaskFilters = { page: 1, limit: 9 };

function buildFormData(values: TaskFormValues) {
  const fd = new FormData();
  fd.append('title', values.title);
  if (values.description) fd.append('description', values.description);
  fd.append('status', values.status);
  fd.append('priority', values.priority);
  if (values.dueDate) fd.append('dueDate', new Date(values.dueDate).toISOString());
  if (values.location) fd.append('location', values.location);
  if (values.file) fd.append('file', values.file);
  return fd;
}

function DashboardContent() {
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['tasks', filters],
    queryFn: async () => {
      const params: Record<string, any> = { page: filters.page, limit: filters.limit };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.search) params.search = filters.search;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      const { data } = await api.get<PaginatedTasks>('/tasks', { params });
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: TaskFormValues) =>
      api.post('/tasks', buildFormData(values), {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: TaskFormValues }) =>
      api.put(`/tasks/${id}`, buildFormData(values), {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  function openCreate() {
    setEditingTask(null);
    setModalOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setModalOpen(true);
  }

  async function handleFormSubmit(values: TaskFormValues) {
    if (editingTask) {
      await updateMutation.mutateAsync({ id: editingTask._id, values });
    } else {
      await createMutation.mutateAsync(values);
    }
  }

  function handleDelete(id: string) {
    if (confirm('Delete this task? This cannot be undone.')) {
      deleteMutation.mutate(id);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <FilterBar filters={filters} onChange={setFilters} onCreate={openCreate} />

        {isLoading && (
          <div className="flex justify-center py-16 text-gray-400">Loading tasks...</div>
        )}

        {isError && (
          <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            Failed to load tasks. Please check your connection and try again.
          </div>
        )}

        {!isLoading && !isError && data?.data.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 py-16 text-gray-400">
            <ClipboardList className="h-8 w-8" />
            <p className="text-sm">No tasks yet. Create your first one!</p>
          </div>
        )}

        {!isLoading && !isError && data && data.data.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.data.map((task) => (
                <TaskCard key={task._id} task={task} onEdit={openEdit} onDelete={handleDelete} />
              ))}
            </div>

            <Pagination
              page={data.meta.page}
              lastPage={data.meta.lastPage}
              total={data.meta.total}
              onPageChange={(page) => setFilters({ ...filters, page })}
            />
          </>
        )}
      </main>

      {modalOpen && (
        <TaskFormModal
          initial={editingTask}
          onClose={() => setModalOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
