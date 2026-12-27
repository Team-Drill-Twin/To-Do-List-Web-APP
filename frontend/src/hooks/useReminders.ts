import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as reminderService from '../services/reminders'

export function useReminders() {
  return useQuery({ queryKey: ['reminders'], queryFn: reminderService.fetchReminders })
}

export function useCreateReminder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reminderService.createReminder,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['reminders'] }),
  })
}

export function useCancelReminder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reminderService.cancelReminder,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['reminders'] }),
  })
}
