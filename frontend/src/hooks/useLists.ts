import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as listService from '../services/lists'

export function useLists() {
  return useQuery({ queryKey: ['lists'], queryFn: listService.fetchLists })
}

export function useSaveList() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, name }: { id?: number; name: string }) => {
      if (id === undefined) return (await listService.createList(name)).id
      await listService.renameList(id, name)
      return id
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['lists'] }),
  })
}

export function useDeleteList() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: listService.deleteList,
    // Deleting a list removes its tasks and their reminders on the server.
    onSettled: () =>
      Promise.all(
        ['lists', 'tasks', 'reminders'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  })
}
