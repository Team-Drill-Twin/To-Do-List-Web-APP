import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../context/ToastContext'
import * as notificationService from '../services/notifications'

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.fetchNotifications,
    refetchInterval: 60_000,
  })
}

export function useMarkRead() {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    // The API marks one notification per request.
    mutationFn: (ids: number[]) =>
      Promise.all(ids.map((id) => notificationService.markNotificationRead(id))),
    onError: (error) => toast.failure(error),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}
