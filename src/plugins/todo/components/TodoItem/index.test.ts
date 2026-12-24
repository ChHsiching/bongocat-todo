import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'

import type { Todo, TodoStatus } from '@/plugins/todo'

import zhCN from '@/locales/zh-CN.json'

import TodoItem from './index.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  messages: { 'zh-CN': zhCN },
})

// Fixed clock: 2026-06-15 10:00 local time
const NOW = new Date(2026, 5, 15, 10, 0, 0).getTime()

function mountTodoItem(overrides: Partial<Todo>) {
  const todo: Todo = {
    id: 't1',
    title: '测试',
    status: 'pending',
    priority: 'medium',
    createdAt: NOW,
    updatedAt: NOW,
    deviceId: 'dev',
    ...overrides,
  }
  return mount(TodoItem, {
    props: { todo },
    global: { plugins: [i18n] },
  })
}

describe('todoItem 到期视觉状态', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('今天到期（时间未过）→ due-soon 蓝色提示，非 urgent', () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] })

    const wrapper = mountTodoItem({ dueDate: new Date(2026, 5, 15, 14, 30).getTime() })

    const classes = wrapper.find('.due').classes()
    expect(classes).toContain('due-soon')
    expect(classes).not.toContain('urgent')
  })

  it('昨天到期 → urgent 红色警示，非 due-soon', () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] })

    const wrapper = mountTodoItem({ dueDate: new Date(2026, 5, 14, 14, 30).getTime() })

    const classes = wrapper.find('.due').classes()
    expect(classes).toContain('urgent')
    expect(classes).not.toContain('due-soon')
  })

  it('明天到期 → 既无 due-soon 也无 urgent', () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] })

    const wrapper = mountTodoItem({ dueDate: new Date(2026, 5, 16, 14, 30).getTime() })

    const classes = wrapper.find('.due').classes()
    expect(classes).not.toContain('due-soon')
    expect(classes).not.toContain('urgent')
  })
})

it.each<[TodoStatus, string]>([
  ['pending', '未开始'],
  ['in-progress', '进行中'],
  ['completed', '已完成'],
])('announces the %s status and toggles once per action', async (status, label) => {
  const wrapper = mountTodoItem({ status })
  const checkbox = wrapper.get('[role="button"]')

  expect(checkbox.attributes('aria-label')).toBe(`${label}: 测试`)
  expect(checkbox.attributes('tabindex')).toBe('0')
  await checkbox.trigger('click')
  await checkbox.trigger('keydown', { key: 'Enter' })
  await checkbox.trigger('keydown', { key: ' ' })
  expect(wrapper.emitted('toggle')).toEqual([['t1'], ['t1'], ['t1']])
})
