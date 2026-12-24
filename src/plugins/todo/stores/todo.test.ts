import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useTodoStore } from './todo'

describe('useTodoStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('createTodo', () => {
    it('trims the title and initializes a pending task with its creation metadata', () => {
      const todoStore = useTodoStore()
      const now = 1_700_000_000_000

      const todo = todoStore.createTodo({ title: '  买牛奶  ' }, 'device-abc', now)!

      expect(todo.id).toBeTruthy()
      expect(todo.title).toBe('买牛奶')
      expect(todo.status).toBe('pending')
      expect(todo.priority).toBe('medium')
      expect(todo.createdAt).toBe(now)
      expect(todo.updatedAt).toBe(now)
      expect(todo.deviceId).toBe('device-abc')
      expect(todo.deletedAt).toBeUndefined()
      expect(todo.dueDate).toBeUndefined()
    })

    it('不传 now 时用 Date.now()', () => {
      const todoStore = useTodoStore()
      const before = Date.now()

      const todo = todoStore.createTodo({ title: 'x' }, 'dev')!

      const after = Date.now()

      expect(todo.createdAt).toBeGreaterThanOrEqual(before)
      expect(todo.createdAt).toBeLessThanOrEqual(after)
      expect(todo.updatedAt).toBe(todo.createdAt)
    })

    it.each([
      { priority: 'high' },
      { dueDate: 1_700_000_000_000 },
      { priority: 'low', dueDate: 1_700_000_000_000 },
    ] as const)('accepts draft fields %j', (fields) => {
      const todo = useTodoStore().createTodo({ title: '喂猫', ...fields }, 'dev')
      expect(todo).toMatchObject(fields)
    })
  })

  describe('visibleTodos', () => {
    it('软删除的 todo 不出现在可见列表', () => {
      const todoStore = useTodoStore()

      const alive = todoStore.createTodo({ title: '活着' }, 'dev', 100)!
      const dead = todoStore.createTodo({ title: '已删' }, 'dev', 100)!

      todoStore.softDeleteTodo(dead.id, 200)

      expect(todoStore.visibleTodos.map(t => t.id)).toEqual([alive.id])
    })

    it('includes visible children so the panel can render nested branches', () => {
      const todoStore = useTodoStore()
      const parent = todoStore.createTodo({ title: 'Parent' }, 'dev', 100)!
      const child = todoStore.createTodo({ title: 'Child', parentId: parent.id }, 'dev', 200)!

      expect(todoStore.visibleTodos.map(todo => todo.id)).toEqual([parent.id, child.id])
    })
  })

  describe('updateTodo', () => {
    it('合并 patch 并刷新 updatedAt', () => {
      const todoStore = useTodoStore()

      const todo = todoStore.createTodo({ title: '原标题' }, 'dev', 100)!

      todoStore.updateTodo(todo.id, { title: '新标题', status: 'completed' }, 200)

      expect(todo.title).toBe('新标题')
      expect(todo.status).toBe('completed')
      expect(todo.updatedAt).toBe(200)
      expect(todo.createdAt).toBe(100)
    })

    it('不存在的 id 静默忽略', () => {
      const todoStore = useTodoStore()

      expect(() => todoStore.updateTodo('不存在', { title: 'x' }, 100)).not.toThrow()
    })

    it('能更新优先级', () => {
      const todoStore = useTodoStore()

      const todo = todoStore.createTodo({ title: '任务' }, 'dev', 100)!

      expect(todo.priority).toBe('medium')

      todoStore.updateTodo(todo.id, { priority: 'high' }, 200)

      expect(todo.priority).toBe('high')
      expect(todo.updatedAt).toBe(200)
    })
  })

  describe('toggleTodo', () => {
    it('cycles pending → in-progress → completed → pending and updates updatedAt', () => {
      const todoStore = useTodoStore()

      const todo = todoStore.createTodo({ title: '任务' }, 'dev', 100)!

      todoStore.toggleTodo(todo.id, 200)

      expect(todo.status).toBe('in-progress')
      expect(todo.updatedAt).toBe(200)

      todoStore.toggleTodo(todo.id, 300)

      expect(todo.status).toBe('completed')
      expect(todo.updatedAt).toBe(300)

      todoStore.toggleTodo(todo.id, 400)

      expect(todo.status).toBe('pending')
      expect(todo.updatedAt).toBe(400)
    })
  })

  describe('softDeleteTodo', () => {
    it('打 deletedAt 时间戳，移出可见列表，但 todos 原始数组保留', () => {
      const todoStore = useTodoStore()

      const todo = todoStore.createTodo({ title: '要删' }, 'dev', 100)!

      todoStore.softDeleteTodo(todo.id, 500)

      expect(todo.deletedAt).toBe(500)
      expect(todo.updatedAt).toBe(500)
      expect(todoStore.todos.map(t => t.id)).toContain(todo.id)
      expect(todoStore.visibleTodos.map(t => t.id)).not.toContain(todo.id)
    })

    it('不存在的 id 静默忽略', () => {
      const todoStore = useTodoStore()

      expect(() => todoStore.softDeleteTodo('不存在', 100)).not.toThrow()
    })
  })
})
