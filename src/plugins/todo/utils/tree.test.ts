import { describe, expect, it } from 'vitest'

import type { Todo, TodoPriority, TodoStatus } from '@/plugins/todo'

import { compareTodos, todoTree } from './tree'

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

describe('compareTodos', () => {
  it('orders statuses in-progress, pending, completed', () => {
    const statuses: TodoStatus[] = ['completed', 'pending', 'in-progress', 'pending', 'completed', 'in-progress']

    expect(statuses.map(status => todo(status, 'low')).sort(compareTodos).map(item => item.status))
      .toEqual(['in-progress', 'in-progress', 'pending', 'pending', 'completed', 'completed'])
  })

  it('orders each status by high, medium, low priority', () => {
    const priorities: TodoPriority[] = ['low', 'high', 'medium', 'high', 'low', 'medium']

    expect(priorities.map(priority => todo('pending', priority)).sort(compareTodos).map(item => item.priority))
      .toEqual(['high', 'high', 'medium', 'medium', 'low', 'low'])
  })

  it('prioritises status over priority and priority over due date', () => {
    const items = [
      todo('pending', 'high', 1),
      todo('in-progress', 'low', 10_000),
      todo('completed', 'high', 1),
      todo('pending', 'high', 5),
    ]
    expect(items.sort(compareTodos).map(item => [item.status, item.priority, item.dueDate]))
      .toEqual([['in-progress', 'low', 10_000], ['pending', 'high', 1], ['pending', 'high', 5], ['completed', 'high', 1]])
  })

  it('puts dated before undated within a status/priority group, then oldest first', () => {
    const items = [
      todo('pending', 'medium', undefined, 100),
      todo('pending', 'medium', undefined, 200),
      todo('pending', 'medium', 50, 100),
      todo('pending', 'medium', 80, 50),
    ]
    expect(items.sort(compareTodos).map(item => [item.dueDate, item.createdAt])).toEqual([[50, 100], [80, 50], [undefined, 100], [undefined, 200]])
  })

  it('breaks equal deadlines by creation time', () => {
    const later = todo('pending', 'medium', 500, 200)
    const earlier = todo('pending', 'medium', 500, 100)
    expect([later, earlier].sort(compareTodos)).toEqual([earlier, later])
  })

  it('does not mutate the list while sorting', () => {
    const input = [todo('completed', 'low'), todo('in-progress', 'low'), todo('pending', 'low')]
    const ids = input.map(item => item.id)
    expect(todoTree(input).roots.map(item => item.id)).toEqual([ids[1], ids[2], ids[0]])
    expect(input.map(item => item.id)).toEqual(ids)
  })
})
