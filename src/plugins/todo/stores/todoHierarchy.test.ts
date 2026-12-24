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
    const parent = store.createTodo({ title: 'Plan trip', dueDate, priority: 'high' }, 'dev', 100)!

    const original = { ...parent }
    const child = store.createTodo({ title: '  Book tickets  ', parentId: parent.id }, 'dev', 200)!

    expect(child).toMatchObject({ title: 'Book tickets', parentId: parent.id, priority: 'high', dueDate, status: 'pending' })
    expect(parent).toEqual(original)
  })

  it('allows overriding or clearing inherited defaults', () => {
    const store = useTodoStore()
    const parent = store.createTodo({ title: 'Plan trip', dueDate: 1_800_000_000_000, priority: 'high' }, 'dev', 100)!

    const child = store.createTodo({ title: 'Buy a map', parentId: parent.id, priority: 'low', dueDate: undefined }, 'dev', 200)!

    expect(child.priority).toBe('low')
    expect(child.dueDate).toBeUndefined()
  })

  it('rejects blank titles with or without a parent', () => {
    const store = useTodoStore()
    const parent = store.createTodo({ title: 'Plan trip' }, 'dev', 100)!

    expect(store.createTodo({ title: '   ', parentId: parent.id }, 'dev')).toBeUndefined()
    expect(store.createTodo({ title: '   ' }, 'dev')).toBeUndefined()
    expect(store.todos).toHaveLength(1)
  })

  it('rejects children of missing or deleted parents', () => {
    const store = useTodoStore()
    const parent = store.createTodo({ title: 'Plan trip' }, 'dev', 100)!
    store.softDeleteTodo(parent.id, 200)

    expect(store.createTodo({ title: 'Child', parentId: parent.id }, 'dev', 300)).toBeUndefined()
    expect(store.createTodo({ title: 'Child', parentId: 'missing' }, 'dev', 300)).toBeUndefined()
    expect(store.todos).toHaveLength(1)
  })

  it('keeps a parent independent of child completion and deletion', () => {
    const store = useTodoStore()
    const parent = store.createTodo({ title: 'Publish' }, 'dev', 100)!
    const child = store.createTodo({ title: 'Edit', parentId: parent.id }, 'dev', 200)!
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
    const level1 = store.createTodo({ title: 'L1' }, 'dev', 100)!
    const level2 = store.createTodo({ title: 'L2', parentId: level1.id }, 'dev', 200)!
    const level3 = store.createTodo({ title: 'L3', parentId: level2.id }, 'dev', 300)!
    const level4 = store.createTodo({ title: 'L4', parentId: level3.id }, 'dev', 400)!

    expect(store.createTodo({ title: 'L5', parentId: level4.id }, 'dev', 500)).toBeUndefined()
    expect(store.todos).toHaveLength(4)
    expect(level4.parentId).toBe(level3.id)
    expect(level3.parentId).toBe(level2.id)
    expect(level2.parentId).toBe(level1.id)
    expect(level1.parentId).toBeUndefined()
  })

  it('soft deletes the complete subtree, leaving siblings and other parents untouched', () => {
    const store = useTodoStore()
    const parent = store.createTodo({ title: 'Parent' }, 'dev', 100)!
    const otherParent = store.createTodo({ title: 'Other' }, 'dev', 100)!
    const child = store.createTodo({ title: 'Child', parentId: parent.id }, 'dev', 200)!
    const grandchild = store.createTodo({ title: 'Grandchild', parentId: child.id }, 'dev', 300)!
    const sibling = store.createTodo({ title: 'Sibling', parentId: parent.id }, 'dev', 400)!
    const otherChild = store.createTodo({ title: 'Other child', parentId: otherParent.id }, 'dev', 500)!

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
    const parent = store.createTodo({ title: 'Parent' }, 'dev', 100)!
    const child = store.createTodo({ title: 'Child', parentId: parent.id }, 'dev', 200)!
    store.softDeleteTodo(parent.id, 300)

    store.softDeleteTodo(parent.id, 500)

    expect(parent.deletedAt).toBe(300)
    expect(child.deletedAt).toBe(300)
  })
})
