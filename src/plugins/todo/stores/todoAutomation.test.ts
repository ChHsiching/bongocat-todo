import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Todo } from './todo'

import { useTodoStore } from './todo'

function check(store: ReturnType<typeof useTodoStore>, id: string, now: number) {
  store.updateTodo(id, { status: 'completed' }, now)
}

describe('automatic parent completion', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('is enabled by default and completes the parent after its last direct child', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child1 = store.createChildTodo(parent.id, 'First', 'dev', 200)!
    const child2 = store.createChildTodo(parent.id, 'Second', 'dev', 300)!

    check(store, child1.id, 400)
    expect(parent.status).toBe('pending')
    expect(parent.autoCompleted).toBeUndefined()
    check(store, child2.id, 500)

    expect(parent.status).toBe('completed')
    expect(parent.updatedAt).toBe(500)
    expect(parent.autoCompleted).toBe(true)
    expect(child1.updatedAt).toBe(400)
  })

  it('does not auto-uncomplete a manually completed parent or add checks when children are unfinished', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    store.updateTodo(parent.id, { status: 'completed' }, 150)
    delete parent.autoCompleted
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    const doing = store.createChildTodo(parent.id, 'Doing', 'dev', 300)!

    store.updateTodo(doing.id, { status: 'in-progress' }, 400)
    expect(parent.status).toBe('completed')
    check(store, child.id, 500)
    expect(parent.status).toBe('completed')
    store.toggleTodo(doing.id, 600)
    expect(doing.status).toBe('completed')
    expect(parent.status).toBe('completed')
  })

  it('does not complete a parent with no children or when a child is merely in progress', () => {
    const store = useTodoStore()
    const solo = store.createTodo('Solo', 'dev', 100)
    store.updateTodo(solo.id, { status: 'in-progress' }, 200)
    expect(solo.status).toBe('in-progress')

    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    store.toggleTodo(child.id, 300)
    expect(child.status).toBe('in-progress')
    expect(parent.status).toBe('pending')
  })

  it('reverts only itself-auto-completed parents when a child or a new child becomes unfinished', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    check(store, child.id, 300)
    expect(parent.autoCompleted).toBe(true)

    store.toggleTodo(child.id, 400)
    expect(child.status).toBe('pending')
    expect(parent.status).toBe('pending')
    expect(parent.autoCompleted).toBeUndefined()

    check(store, child.id, 500)
    store.createChildTodo(parent.id, 'New child', 'dev', 600)
    expect(parent.status).toBe('pending')

    const manuallyDone = store.createTodo('Manually done', 'dev', 100)
    store.updateTodo(manuallyDone.id, { status: 'completed' }, 150)
    store.createChildTodo(manuallyDone.id, 'Child', 'dev', 200)
    expect(manuallyDone.status).toBe('completed')
  })

  it('leaves a manually completed parent completed when a child becomes unfinished', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    store.updateTodo(parent.id, { status: 'completed' }, 250)
    store.toggleTodo(child.id, 300)
    expect(parent.status).toBe('completed')
  })

  it('treats manual unchecking as an override until the next time all subtasks are completed', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child1 = store.createChildTodo(parent.id, 'Child 1', 'dev', 200)!
    const child2 = store.createChildTodo(parent.id, 'Child 2', 'dev', 300)!
    check(store, child1.id, 400)
    check(store, child2.id, 500)
    expect(parent.status).toBe('completed')

    store.toggleTodo(parent.id, 600)
    expect(parent.status).toBe('pending')
    expect(parent.autoCompleted).toBeUndefined()
    expect(child1.status).toBe('completed')
    expect(child2.status).toBe('completed')
    expect(parent.updatedAt).toBe(600)

    store.toggleTodo(child2.id, 700)
    store.toggleTodo(child2.id, 800)
    store.toggleTodo(child2.id, 900)
    expect(parent.status).toBe('completed')
    expect(parent.autoCompleted).toBe(true)
    expect(parent.updatedAt).toBe(900)
  })

  it('cascades through all four levels from the bottom up', () => {
    const store = useTodoStore()
    const l1 = store.createTodo('L1', 'dev', 100)
    const l2 = store.createChildTodo(l1.id, 'L2', 'dev', 200)!
    const l3 = store.createChildTodo(l2.id, 'L3', 'dev', 300)!
    const l4 = store.createChildTodo(l3.id, 'L4', 'dev', 400)!

    store.toggleTodo(l4.id, 500)
    expect(l4.status).toBe('in-progress')
    expect([l1.status, l2.status, l3.status]).toEqual(['pending', 'pending', 'pending'])
    store.toggleTodo(l4.id, 600)
    expect(l4.status).toBe('completed')
    expect(l3.status).toBe('completed')
    expect(l2.status).toBe('completed')
    expect(l1.status).toBe('completed')
    expect([l1, l2, l3].every(item => item.autoCompleted)).toBe(true)

    store.toggleTodo(l4.id, 700)
    expect(l4.status).toBe('pending')
    expect([l1.status, l2.status, l3.status]).toEqual(['pending', 'pending', 'pending'])
  })

  it('waits for all branches before completing a shared ancestor', () => {
    const store = useTodoStore()
    const root = store.createTodo('Root', 'dev', 100)
    const a = store.createChildTodo(root.id, 'A', 'dev', 200)!
    const b = store.createChildTodo(root.id, 'B', 'dev', 300)!
    const a1 = store.createChildTodo(a.id, 'A1', 'dev', 400)!

    check(store, a1.id, 500)
    expect(a.status).toBe('completed')
    expect(root.status).toBe('pending')
    check(store, b.id, 600)
    expect(root.status).toBe('completed')

    store.toggleTodo(b.id, 700)
    expect(root.status).toBe('pending')
    expect(a.status).toBe('completed')
  })

  it('can be disabled without unchecking parents and re-enabled to catch up immediately', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    const untouched = store.createTodo('Untouched', 'dev', 100)
    const untouchedChild = store.createChildTodo(untouched.id, 'Child', 'dev', 200)!

    store.setAutoCompleteParents(false)
    check(store, child.id, 300)
    expect(parent.status).toBe('pending')
    store.createChildTodo(parent.id, 'Another child', 'dev', 400)
    expect(parent.status).toBe('pending')

    check(store, untouchedChild.id, 500)
    expect(untouched.status).toBe('pending')

    store.setAutoCompleteParents(true, 600)
    expect(parent.status).toBe('pending')
    check(store, store.todos.find(item => item.parentId === parent.id && item.status === 'pending')!.id, 700)
    expect(parent.status).toBe('completed')
  })

  it('does not automatically check a finished parent back just because the preference is switched on', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    store.setAutoCompleteParents(false)
    check(store, child.id, 300)
    store.toggleTodo(parent.id, 350)
    store.toggleTodo(parent.id, 360)
    store.toggleTodo(parent.id, 370)
    store.setAutoCompleteParents(true, 400)
    expect(parent.status).toBe('completed')
  })

  it('counts only visible children and reconciles the remaining parent after deletion', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const remaining = store.createChildTodo(parent.id, 'Remaining', 'dev', 200)!
    const toDelete = store.createChildTodo(parent.id, 'To delete', 'dev', 300)!
    check(store, remaining.id, 350)
    store.softDeleteTodo(toDelete.id, 400)
    expect(toDelete.status).toBe('pending')
    expect(parent.status).toBe('completed')
    expect(parent.updatedAt).toBe(400)

    store.toggleTodo(parent.id, 500)
    store.toggleTodo(remaining.id, 600)
    expect(parent.status).toBe('pending')
    store.softDeleteTodo(remaining.id, 700)
    expect(parent.status).toBe('pending')
  })

  it('handles manual status updates and parentless updates', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    store.updateTodo(child.id, { status: 'completed' }, 400)
    expect(parent.status).toBe('completed')
    store.updateTodo(parent.id, { title: 'Renamed', status: 'pending' }, 500)
    expect(parent.autoCompleted).toBeUndefined()
    expect(parent.status).toBe('pending')
    expect(parent.title).toBe('Renamed')
    expect(parent.updatedAt).toBe(500)
  })
})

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
    store.init(1000)

    expect(store.todos.map(item => [item.id, item.status])).toEqual([['open', 'pending'], ['done', 'completed']])
    expect(store.todos.every(item => !('completed' in item))).toBe(true)
    expect(store.todos[0]!.dueDate).toBe(1_800_000_000_000)
    expect(store.todos[0]!.updatedAt).toBe(100)
  })

  it('does not overwrite valid v2 states and is idempotent', () => {
    const store = useTodoStore()
    store.todos.push(legacy('open', false), legacy('done', true))
    store.init(1000)
    store.toggleTodo('open', 2000)
    store.toggleTodo('done', 3000)
    store.init(4000)
    expect(store.todos.map(item => [item.id, item.status])).toEqual([['open', 'in-progress'], ['done', 'pending']])
    expect(store.todos.map(item => item.updatedAt)).toEqual([2000, 3000])
  })

  it('preserves a parentless v1 completed item', () => {
    const store = useTodoStore()
    store.todos.push(legacy('done', true))
    store.init(1000)
    store.toggleTodo('done', 2000)
    expect(store.todos[0]!.status).toBe('pending')
  })
})
