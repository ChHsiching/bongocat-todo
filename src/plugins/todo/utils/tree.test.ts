import { describe, expect, it } from 'vitest'

import type { Todo, TodoPriority, TodoStatus } from '@/plugins/todo'

import { todoTree } from './tree'

function todo(status: TodoStatus, priority: TodoPriority, dueDate?: number, createdAt = 100): Todo {
  return {
    id: `${status}-${priority}-${createdAt}`,
    title: 'Task',
    status,
    priority,
    dueDate,
    createdAt,
    updatedAt: 100,
    deviceId: 'dev',
  }
}

describe('todoTree', () => {
  it('orders sections without rearranging the source list', () => {
    const done = todo('completed', 'high')
    const open = todo('pending', 'medium')
    const doing = todo('in-progress', 'low')
    const input = [done, doing, open]

    expect(todoTree(input).roots).toEqual([doing, open, done])
    expect(input).toEqual([done, doing, open])
  })

  it('orders in-progress roots by creation time but in-progress siblings by priority', () => {
    const first = todo('in-progress', 'low', undefined, 100)
    const second = todo('in-progress', 'high', 500, 200)
    const low = { ...first, id: 'low', parentId: first.id }
    const high = { ...second, id: 'high', parentId: first.id }
    const later = { ...high, id: 'later', dueDate: 600, createdAt: 100 }
    const pending = { ...todo('pending', 'high'), parentId: first.id }
    const done = { ...todo('completed', 'high'), parentId: first.id }

    const tree = todoTree([second, done, pending, low, later, high, first])

    expect(tree.roots).toEqual([first, second])
    expect(tree.children.get(first.id)).toEqual([high, later, low, pending, done])
  })

  it('sorts by priority, then deadline and creation time, with undated peers last', () => {
    const high = todo('pending', 'high')
    const low = todo('pending', 'low', 1)
    const earlier = todo('pending', 'medium', 50, 100)
    const later = todo('pending', 'medium', 50, 200)
    const next = todo('pending', 'medium', 80, 50)
    const undated = todo('pending', 'medium', undefined, 10)
    const last = todo('pending', 'medium', undefined, 20)

    const tree = todoTree([last, undated, low, next, later, earlier, high])

    expect(tree.roots).toEqual([high, earlier, later, next, undated, last, low])
  })
})
