import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Todo } from './todo'

import { useTodoStore } from './todo'

describe('v1 store migration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  function legacy(id: string, completed: boolean, extra: Partial<Todo> = {}) {
    return { id, title: id, completed, priority: 'medium', createdAt: 100, updatedAt: 100, deviceId: 'dev', ...extra } as Todo
  }

  it('maps the legacy boolean to pending or completed and drops the old field', () => {
    const store = useTodoStore()
    store.todos.push(legacy('open', false, { dueDate: 1_800_000_000_000 }), legacy('done', true))
    store.init()

    expect(store.todos.map(item => [item.id, item.status])).toEqual([['open', 'pending'], ['done', 'completed']])
    expect(store.todos.every(item => !('completed' in item))).toBe(true)
    expect(store.todos[0]!.dueDate).toBe(1_800_000_000_000)
    expect(store.todos[0]!.updatedAt).toBe(100)
  })

  it('does not overwrite valid v2 states and is idempotent', () => {
    const store = useTodoStore()
    store.todos.push(legacy('open', false), legacy('done', true))
    store.init()
    store.toggleTodo('open', 2000)
    store.toggleTodo('done', 3000)
    store.init()
    expect(store.todos.map(item => [item.id, item.status])).toEqual([['open', 'in-progress'], ['done', 'pending']])
    expect(store.todos.map(item => item.updatedAt)).toEqual([2000, 3000])
  })

  it('persists the migration flag and restores the current status on a fresh load', () => {
    const store = useTodoStore()
    store.todos.push(legacy('a', false), legacy('b', true, { deletedAt: 70 }))
    store.init()
    store.toggleTodo('a', 2000)

    const saved = JSON.parse(JSON.stringify(store.$state))
    expect(saved.migrated).toBe(true)
    const restored = useTodoStore(createPinia())
    restored.$patch(saved)
    restored.init()
    expect(restored.visibleTodos.map(item => item.status)).toEqual(['in-progress'])
    expect(restored.todos[1]).toMatchObject({ deletedAt: 70, status: 'completed' })
  })

  it('preserves a parentless v1 completed item', () => {
    const store = useTodoStore()
    store.todos.push(legacy('done', true))
    store.init()
    store.toggleTodo('done', 2000)
    expect(store.todos[0]!.status).toBe('pending')
  })
})
