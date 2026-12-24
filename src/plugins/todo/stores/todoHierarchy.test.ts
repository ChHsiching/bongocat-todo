import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useTodoStore } from './todo'

describe('todo hierarchy', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inherits the parent priority and due date without modifying the parent', () => {
    const store = useTodoStore()
    const dueDate = 1_800_000_000_000
    const parent = store.createTodo('Plan trip', 'dev', 100, dueDate, 'high')

    const child = store.createChildTodo(parent.id, '  Book tickets  ', 'dev', 200)!

    expect(child.title).toBe('Book tickets')
    expect(child.priority).toBe('high')
    expect(child.dueDate).toBe(dueDate)
    expect(child.status).toBe('pending')
    expect(child.parentId).toBe(parent.id)
    expect(child.createdAt).toBe(200)
    expect(child.updatedAt).toBe(200)
    expect(child.deviceId).toBe('dev')
    expect(parent).toEqual({
      id: parent.id,
      title: 'Plan trip',
      status: 'pending',
      priority: 'high',
      dueDate,
      createdAt: 100,
      updatedAt: 100,
      deviceId: 'dev',
    })
  })

  it('allows overriding or clearing inherited defaults', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Plan trip', 'dev', 100, 1_800_000_000_000, 'high')

    const child = store.createChildTodo(parent.id, 'Buy a map', 'dev', 200, { priority: 'low', dueDate: undefined })!

    expect(child.priority).toBe('low')
    expect(child.dueDate).toBeUndefined()
    expect(child.priority).not.toBe(parent.priority)
  })

  it('does not create blank children or children of missing/deleted parents', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Plan trip', 'dev', 100)
    store.softDeleteTodo(parent.id, 200)

    expect(store.createChildTodo(parent.id, 'Child', 'dev', 300)).toBeUndefined()
    expect(store.createChildTodo('missing', 'Child', 'dev', 300)).toBeUndefined()
    expect(store.createChildTodo('missing', '   ', 'dev', 300)).toBeUndefined()
    expect(store.todos).toHaveLength(1)
  })

  it('keeps a parent independent of child completion and deletion', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Publish', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Edit', 'dev', 200)!
    store.toggleTodo(parent.id, 300)
    store.toggleTodo(child.id, 400)
    store.toggleTodo(child.id, 500)
    expect(child.status).toBe('completed')
    expect(parent.status).toBe('in-progress')
    store.softDeleteTodo(child.id, 600)
    expect(parent.updatedAt).toBe(300)
  })

  it('accepts four levels and rejects a fifth', () => {
    const store = useTodoStore()
    const level1 = store.createTodo('L1', 'dev', 100)
    const level2 = store.createChildTodo(level1.id, 'L2', 'dev', 200)!
    const level3 = store.createChildTodo(level2.id, 'L3', 'dev', 300)!
    const level4 = store.createChildTodo(level3.id, 'L4', 'dev', 400)!

    expect(store.createChildTodo(level4.id, 'L5', 'dev', 500)).toBeUndefined()
    expect(store.todos).toHaveLength(4)
    expect(level4.parentId).toBe(level3.id)
    expect(level3.parentId).toBe(level2.id)
    expect(level2.parentId).toBe(level1.id)
    expect(level1.parentId).toBeUndefined()
  })

  it('soft deletes the complete subtree, leaving siblings and other parents untouched', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const otherParent = store.createTodo('Other', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    const grandchild = store.createChildTodo(child.id, 'Grandchild', 'dev', 300)!
    const sibling = store.createChildTodo(parent.id, 'Sibling', 'dev', 400)!
    const otherChild = store.createChildTodo(otherParent.id, 'Other child', 'dev', 500)!

    store.softDeleteTodo(child.id, 900)

    expect(child.deletedAt).toBe(900)
    expect(grandchild.deletedAt).toBe(900)
    expect(grandchild.updatedAt).toBe(900)
    expect(store.visibleTodos.map(todo => todo.id)).toEqual([parent.id, otherParent.id, sibling.id, otherChild.id])
    expect(store.todos).toHaveLength(6)
    expect(grandchild.title).toBe('Grandchild')
  })

  it('does not rewrite deletion timestamps when deleting a parent twice', () => {
    const store = useTodoStore()
    const parent = store.createTodo('Parent', 'dev', 100)
    const child = store.createChildTodo(parent.id, 'Child', 'dev', 200)!
    store.softDeleteTodo(parent.id, 300)

    store.softDeleteTodo(parent.id, 500)

    expect(parent.deletedAt).toBe(300)
    expect(child.deletedAt).toBe(300)
  })
})
