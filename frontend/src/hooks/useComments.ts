import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { notificationsKey } from './useNotifications'
import type { TaskComment } from '../types'

const commentsKey = (taskId: string) => ['comments', taskId] as const

export function useComments(taskId: string) {
  return useQuery({
    queryKey: commentsKey(taskId),
    // New comments from other people appear without a refresh
    refetchInterval: 5000,
    queryFn: async () => {
      const { data } = await api.get<TaskComment[]>(`/tasks/${taskId}/comments`)
      return data
    },
  })
}

export function useAddComment(taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { content: string; mentionIds: string[] }) => {
      const { data } = await api.post<TaskComment>(
        `/tasks/${taskId}/comments`,
        input,
      )
      return data
    },
    onSuccess: (created) => {
      queryClient.setQueryData<TaskComment[]>(commentsKey(taskId), (old) => [
        created,
        ...(old ?? []),
      ])
      queryClient.invalidateQueries({ queryKey: notificationsKey })
    },
  })
}