import { nanoid } from 'nanoid'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { TODO_STATUS_NEXT } from '../utils/status'
import { TODO_MAX_DEPTH, todoDepth } from '../utils/tree'

export type TodoPriority = 'low' | 'medium' | 'high'
export type TodoStatus = 'pending' | 'in-progress' | 'completed'

export interface TodoChildDefaults {
  dueDate?: number
  priority?: TodoPriority
  status?: TodoStatus
}

export interface Todo {
  id: string
  title: string
  status: TodoStatus
  autoCompleted?: boolean
  priority: TodoPriority
  parentId?: string
  dueDate?: number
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
  const autoCompleteParents = ref(true)

  const visibleTodos = computed(() => {
    return todos.value.filter(todo => todo.deletedAt === undefined)
  })

  const visibleRootTodos = computed(() => visibleTodos.value.filter(todo => !todo.parentId))

  /**
   * Persisted v1 records only have `completed: boolean`. Convert once after hydration;
   * zero-child and v2 records are left alone. `migrated` makes repeated starts a no-op.
   */
  const migrateTodos = () => {
    for (const todo of todos.value as (Todo & { completed?: boolean })[]) {
      if (!['pending', 'in-progress', 'completed'].includes(todo.status)) {
        if (todo.completed !== undefined)
          todo.status = todo.completed ? 'completed' : 'pending'
      }
      if (todo.completed !== undefined)
        delete todo.completed
    }
    migrated.value = true
  }

  const reconcileAncestors = (parentId: string | undefined, now: number) => {
    if (!autoCompleteParents.value)
      return
    const seen = new Set<string>()
    let currentId = parentId

    while (currentId && !seen.has(currentId)) {
      seen.add(currentId)
      const parent = todos.value.find(todo => todo.id === currentId && todo.deletedAt === undefined)
      if (!parent)
        break

      const children = todos.value.filter(todo => todo.parentId === parent.id && todo.deletedAt === undefined)
      // A parent with no children is not governed by the preference.
      if (!children.length)
        break

      if (children.every(child => child.status === 'completed')) {
        if (parent.status !== 'completed') {
          parent.status = 'completed'
          parent.autoCompleted = true
          parent.updatedAt = now
        }
      } else if (parent.autoCompleted) {
        parent.status = 'pending'
        delete parent.autoCompleted
        parent.updatedAt = now
      }
      currentId = parent.parentId
    }
  }

  const reconcileAll = (now: number) => {
    if (!autoCompleteParents.value)
      return
    const parents = new Set(visibleTodos.value.filter(todo => todo.parentId).map(todo => todo.parentId!))
    for (const parentId of parents)
      reconcileAncestors(parentId, now)
  }

  const init = (now: number = Date.now()) => {
    if (!migrated.value) {
      migrateTodos()
    }
    if (autoCompleteParents.value)
      reconcileAll(now)
  }

  const setAutoCompleteParents = (enabled: boolean, now: number = Date.now()) => {
    autoCompleteParents.value = enabled
    reconcileAll(now)
  }

  const createTodo = (
    title: string,
    deviceId: string,
    now: number = Date.now(),
    dueDate?: number,
    priority: TodoPriority = 'medium',
  ): Todo => {
    const trimmed = title.trim()

    const todo: Todo = {
      id: nanoid(),
      title: trimmed,
      status: 'pending',
      priority,
      createdAt: now,
      updatedAt: now,
      deviceId,
    }

    if (dueDate !== undefined) {
      todo.dueDate = dueDate
    }

    todos.value.push(todo)

    return todo
  }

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
    defaults: TodoChildDefaults = {},
  ): Todo | undefined => {
    const trimmed = title.trim()
    const parent = todos.value.find(todo => todo.id === parentId && todo.deletedAt === undefined)
    if (!trimmed || !parent || todoDepth(todos.value, parent.id) >= TODO_MAX_DEPTH)
      return

    const dueDate = 'dueDate' in defaults ? defaults.dueDate : parent.dueDate
    const status = defaults.status ?? 'pending'
    const todo: Todo = {
      id: nanoid(),
      title: trimmed,
      status,
      priority: defaults.priority ?? parent.priority,
      parentId: parent.id,
      createdAt: now,
      updatedAt: now,
      deviceId,
    }

    if (dueDate !== undefined)
      todo.dueDate = dueDate

    todos.value.push(todo)
    reconcileAncestors(parent.id, now)
    return todo
  }

  const updateTodo = (id: string, patch: Partial<Pick<Todo, 'title' | 'status' | 'priority' | 'dueDate'>>, now: number = Date.now()) => {
    const todo = todos.value.find(item => item.id === id)

    if (!todo) {
      return
    }

    const changesStatus = patch.status !== undefined
    Object.assign(todo, patch, { updatedAt: now })
    if (changesStatus) {
      delete todo.autoCompleted
      reconcileAncestors(todo.parentId, now)
    }
  }

  const toggleTodo = (id: string, now: number = Date.now()) => {
    const todo = todos.value.find(item => item.id === id)

    if (!todo) {
      return
    }

    todo.status = TODO_STATUS_NEXT[todo.status]
    todo.updatedAt = now
    delete todo.autoCompleted
    reconcileAncestors(todo.parentId, now)
  }

  const softDeleteTodo = (id: string, now: number = Date.now()) => {
    const todo = todos.value.find(item => item.id === id)
    if (!todo)
      return

    const pending = [id]
    const seen = new Set<string>()

    while (pending.length) {
      const currentId = pending.pop()!
      if (seen.has(currentId))
        continue
      seen.add(currentId)

      const todo = todos.value.find(item => item.id === currentId)
      if (!todo || todo.deletedAt !== undefined)
        continue

      todo.deletedAt = now
      todo.updatedAt = now
      pending.push(...todos.value.filter(item => item.parentId === currentId).map(item => item.id))
    }
    if (todo.parentId)
      reconcileAncestors(todo.parentId, now)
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
    init,
    autoCompleteParents,
    setAutoCompleteParents,
    visibleTodos,
    visibleRootTodos,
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
