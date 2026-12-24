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
    return a.dueDate - b.dueDate || a.createdAt - b.createdAt
  if (a.dueDate !== undefined)
    return -1
  if (b.dueDate !== undefined)
    return 1
  return a.createdAt - b.createdAt
}

/** Group once per list change so each branch can look up its direct children. */
export function groupTodos(todos: readonly Todo[]) {
  const roots: Todo[] = []
  const children = new Map<string, Todo[]>()
  for (const todo of todos) {
    if (todo.deletedAt !== undefined)
      continue
    if (!todo.parentId) {
      roots.push(todo)
      continue
    }
    const siblings = children.get(todo.parentId)
    if (siblings)
      siblings.push(todo)
    else
      children.set(todo.parentId, [todo])
  }
  return { roots, children }
}

export function todoTree(todos: readonly Todo[]) {
  const { roots, children } = groupTodos(todos)
  roots.sort((a, b) => a.status === 'in-progress' && b.status === 'in-progress'
    ? a.createdAt - b.createdAt
    : compareTodos(a, b))
  for (const siblings of children.values())
    siblings.sort(compareTodos)
  return { roots, children }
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
