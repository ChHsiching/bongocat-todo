import type { TodoStatus } from '@/plugins/todo'

export const TODO_STATUS_NEXT: Record<TodoStatus, TodoStatus> = {
  'pending': 'in-progress',
  'in-progress': 'completed',
  'completed': 'pending',
}
