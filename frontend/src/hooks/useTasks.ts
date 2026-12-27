import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useToast } from '../context/ToastContext'
import { statusOf } from '../services/api'
import * as taskService from '../services/tasks'
import type { Task, TaskChanges, TaskList } from '../types'

export function useTasks(listId?: number) {
  return useQuery({
    queryKey: ['tasks', listId ?? 'all'],
    queryFn: () => taskService.fetchTasks(listId),
  })
}

/** Tasks feed list counts, and completing or deleting one also affects its reminders. */
function refreshTaskData(queryClient: QueryClient) {
  return Promise.all(
    ['tasks', 'lists', 'reminders'].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  )
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: taskService.createTask,
    onSettled: () => refreshTaskData(queryClient),
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, changes }: { id: number; changes: TaskChanges }) =>
      taskService.updateTask(id, changes),
    onSettled: () => refreshTaskData(queryClient),
  })
}

/** Completes or reopens a task, updating the screen before the server answers. */
export function useToggleTask() {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: (task: Task) =>
      taskService.updateTask(task.task_id, { is_completed: !task.is_completed }),
    onMutate: async (task) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['tasks'] }),
        queryClient.cancelQueries({ queryKey: ['lists'] }),
      ])
      const previous = [
        ...queryClient.getQueriesData({ queryKey: ['tasks'] }),
        ...queryClient.getQueriesData({ queryKey: ['lists'] }),
      ]
      const done = !task.is_completed
      queryClient.setQueriesData<Task[]>({ queryKey: ['tasks'] }, (tasks) =>
        tasks?.map((t) => (t.task_id === task.task_id ? { ...t, is_completed: done } : t)),
      )
      queryClient.setQueryData<TaskList[]>(['lists'], (lists) =>
        lists?.map((list) => ({
          ...list,
          items: list.items.map((item) => (item.id === task.task_id ? { ...item, done } : item)),
        })),
      )
      return { previous }
    },
    onSuccess: (_, task) => toast.success(task.is_completed ? 'Task reopened' : 'Task completed'),
    onError: (error, _, context) => {
      // An ended session has already cleared the cache; don't put its data back.
      if (statusOf(error) !== 401) {
        context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data))
      }
      toast.failure(error)
    },
    onSettled: () => refreshTaskData(queryClient),
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: taskService.deleteTask,
    onSettled: () => refreshTaskData(queryClient),
  })
}
