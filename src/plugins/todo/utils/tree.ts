import type { Todo, TodoPriority, TodoStatus } from '@/plugins/todo'

/** A root item counts as the first level; children can be nested three more levels deep. */
export const TODO_MAX_DEPTH = 4

const priorityWeight: Record<TodoPriority, number> = { high: 0, medium: 1, low: 2 }
const statusWeight: Record<TodoStatus, number> = { 'in-progress': 0, 'pending': 1, 'completed': 2 }

export function compareTodos(a: Todo, b: Todo): number {
  const sDiff = statusWeight[a.status] - statusWeight[b.status]
  if (sDiff !== 0)
    return sDiff
  const pDiff = priorityWeight[a.priority] - priorityWeight[b.priority]
  if (pDiff !== 0)
    return pDiff
  if (a.dueDate !== undefined && b.dueDate !== undefined)
    return a.dueDate - b.dueDate
  if (a.dueDate !== undefined)
    return -1
  if (b.dueDate !== undefined)
    return 1
  return a.createdAt - b.createdAt
}

export function todoChildren(todos: readonly Todo[], parentId: string): Todo[] {
  return todos
    .filter(todo => todo.deletedAt === undefined && todo.parentId === parentId)
    .sort(compareTodos)
}

export function todoDepth(todos: readonly Todo[], id: string): number {
  const seen = new Set<string>([id])
  let current = todos.find(todo => todo.id === id)
  let depth = 1

  while (current?.parentId && !seen.has(current.parentId)) {
    seen.add(current.parentId)
    current = todos.find(todo => todo.id === current?.parentId)
    if (!current)
      break
    depth++
  }

  return depth
}
