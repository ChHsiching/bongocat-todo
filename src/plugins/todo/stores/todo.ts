import { nanoid } from 'nanoid'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { TODO_STATUS_NEXT } from '../utils/status'
import { groupTodos, TODO_MAX_DEPTH, todoDepth } from '../utils/tree'

export type TodoPriority = 'low' | 'medium' | 'high'
export type TodoStatus = 'pending' | 'in-progress' | 'completed'

export interface TodoDraft {
  title: string
  priority: TodoPriority
  parentId?: string
  dueDate?: number
}

export interface Todo extends TodoDraft {
  id: string
  status: TodoStatus
  /** @deprecated Read only when migrating pre-tristate records. */
  completed?: boolean
  createdAt: number
  updatedAt: number
  deviceId: string
  deletedAt?: number
}

/**
 * Main store of the todo plugin (D4/D5).
 *
 * - Persistence: reuses `@tauri-store/pinia`'s `saveOnChange` with zero new persistence code,
 *   isomorphic with the cat/general stores. Components call `$tauri.start()` on mount to load, then it is ready to use.
 * - Soft delete: `softDeleteTodo` does not really delete; it stamps `deletedAt` and moves the item
 *   out of the visible list, reserved for Phase 2 sync.
 * - CRUD auto-assignment: create fills id/createdAt/updatedAt/deviceId; update refreshes updatedAt.
 *
 * @see docs/adr/0001-plugin-architecture-for-todo.md D4 / D5
 */
export const useTodoStore = defineStore('todo', () => {
  const todos = ref<Todo[]>([])
  const migrated = ref(false)

  const visibleTodos = computed(() => {
    return todos.value.filter(todo => todo.deletedAt === undefined)
  })

  const init = () => {
    if (migrated.value)
      return

    for (const todo of todos.value) {
      if (todo.completed === undefined)
        continue
      todo.status ??= todo.completed ? 'completed' : 'pending'
      delete todo.completed
    }
    migrated.value = true
  }

  const insertTodo = (draft: TodoDraft, deviceId: string, now: number): Todo => {
    const todo: Todo = {
      id: nanoid(),
      title: draft.title.trim(),
      status: 'pending',
      priority: draft.priority,
      createdAt: now,
      updatedAt: now,
      deviceId,
    }
    if (draft.parentId !== undefined)
      todo.parentId = draft.parentId
    if (draft.dueDate !== undefined)
      todo.dueDate = draft.dueDate
    todos.value.push(todo)
    return todo
  }

  const createTodo = (
    title: string,
    deviceId: string,
    now: number = Date.now(),
    dueDate?: number,
    priority: TodoPriority = 'medium',
  ): Todo => insertTodo({ title, dueDate, priority }, deviceId, now)

  /**
   * Add a direct child. Priority and due date are inherited unless explicitly overridden;
   * `{ dueDate: undefined }` clears an inherited date. Invalid/deleted parents and nesting
   * beyond four levels are rejected.
   */
  const createChildTodo = (
    parentId: string,
    title: string,
    deviceId: string,
    now: number = Date.now(),
    defaults: Partial<Pick<TodoDraft, 'dueDate' | 'priority'>> = {},
  ): Todo | undefined => {
    const parent = todos.value.find(todo => todo.id === parentId && todo.deletedAt === undefined)
    if (!title.trim() || !parent || todoDepth(todos.value, parent.id) >= TODO_MAX_DEPTH)
      return

    return insertTodo({
      title,
      parentId,
      priority: defaults.priority ?? parent.priority,
      dueDate: 'dueDate' in defaults ? defaults.dueDate : parent.dueDate,
    }, deviceId, now)
  }

  const updateTodo = (id: string, patch: Partial<Pick<Todo, 'title' | 'status' | 'priority' | 'dueDate'>>, now: number = Date.now()) => {
    const todo = todos.value.find(item => item.id === id)

    if (!todo) {
      return
    }

    Object.assign(todo, patch, { updatedAt: now })
  }

  const toggleTodo = (id: string, now: number = Date.now()) => {
    const todo = todos.value.find(item => item.id === id)

    if (!todo) {
      return
    }

    todo.status = TODO_STATUS_NEXT[todo.status]
    todo.updatedAt = now
  }

  const softDeleteTodo = (id: string, now: number = Date.now()) => {
    const root = todos.value.find(item => item.id === id)
    if (!root || root.deletedAt !== undefined)
      return

    const { children } = groupTodos(todos.value)
    const pending = [root]
    while (pending.length) {
      const current = pending.pop()!
      if (current.deletedAt !== undefined)
        continue
      current.deletedAt = now
      current.updatedAt = now
      for (const child of children.get(current.id) ?? [])
        pending.push(child)
    }
  }

  /**
   * Panel size after the user's last adjustment (issue #19, logical px).
   * null = never adjusted; the default size is used when opening. Stores logical rather than physical:
   * after switching monitors / changing system scaling, restoring via the current scaleFactor keeps the perceived size from drifting.
   */
  const panelSize = ref<{ width: number, height: number } | null>(null)

  const setPanelSize = (size: { width: number, height: number } | null) => {
    panelSize.value = size
  }

  /**
   * Mini window width after the user's last adjustment (issue #19, logical px; height is fixed at 130 with a single-axis lock).
   * null = never adjusted; the default 380 is used.
   */
  const miniWidth = ref<number | null>(null)

  const setMiniWidth = (width: number | null) => {
    miniWidth.value = width
  }

  return {
    todos,
    migrated,
    init,
    visibleTodos,
    createTodo,
    createChildTodo,
    updateTodo,
    toggleTodo,
    softDeleteTodo,
    panelSize,
    setPanelSize,
    miniWidth,
    setMiniWidth,
  }
})
