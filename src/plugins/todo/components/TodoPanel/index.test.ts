import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'

import type { Todo } from '@/plugins/todo'

import zhCN from '@/locales/zh-CN.json'

import TodoPanel from './index.vue'

function todo(id: string, overrides: Partial<Todo> = {}): Todo {
  return {
    id,
    title: id,
    status: 'pending',
    priority: 'medium',
    createdAt: 100,
    updatedAt: 100,
    deviceId: 'dev',
    ...overrides,
  }
}

function mountPanel(todos: Todo[]) {
  const i18n = createI18n({
    legacy: false,
    locale: 'zh-CN',
    missingWarn: false,
    fallbackWarn: false,
    messages: { 'zh-CN': zhCN },
  })
  return mount(TodoPanel, {
    props: { todos },
    global: {
      plugins: [i18n],
      stubs: { PaperPanel: { template: '<div><slot /></div>' } },
    },
    attachTo: document.body,
  })
}

describe('todoPanel status sections and ordering', () => {
  it('places in-progress above pending and completed, omitting empty sections', () => {
    const wrapper = mountPanel([
      todo('done', { status: 'completed' }),
      todo('open'),
    ])

    expect(wrapper.findAll('.section-label').map(node => node.text())).toEqual(['待办 · 1', '已完成'])

    const wrapper2 = mountPanel([
      todo('done', { status: 'completed' }),
      todo('open'),
      todo('doing', { status: 'in-progress' }),
    ])

    expect(wrapper2.findAll('.section-label').map(node => node.text())).toEqual(['进行中', '待办 · 1', '已完成'])
    expect(wrapper2.findAll('.section-label').map(node => node.attributes('data-section'))).toEqual(['in-progress', 'pending', 'completed'])
    wrapper.unmount()
    wrapper2.unmount()
  })

  it('keeps children inside their parent and sorts them by status, then priority, due date and creation time', async () => {
    const due = 1_900_000_000_000
    const wrapper = mountPanel([
      todo('parent A'),
      todo('parent B'),
      todo('A:done low', { parentId: 'parent A', status: 'completed', priority: 'low' }),
      todo('A:open low', { parentId: 'parent A' }),
      todo('A:doing low', { parentId: 'parent A', status: 'in-progress' }),
      todo('A:doing medium', { parentId: 'parent A', status: 'in-progress', priority: 'high', createdAt: 200 }),
      todo('A:doing medium 2', { parentId: 'parent A', status: 'in-progress', priority: 'high', dueDate: due, createdAt: 300 }),
      todo('A:doing due earlier', { parentId: 'parent A', status: 'in-progress', priority: 'high', dueDate: due - 1000, createdAt: 900 }),
      todo('B:doing low', { parentId: 'parent B', status: 'in-progress', priority: 'low' }),
    ])

    const roots = wrapper.findAll('.todo-list > .todo-branch')
    expect(roots).toHaveLength(2)
    await roots[0].find('.toggle-btn').trigger('click')

    const childTitles = roots[0].findAll(':scope > .todo-children > .todo-branch > .todo-item > .todo-main > .todo-title').map(node => node.text())
    expect(childTitles).toEqual([
      'A:doing due earlier',
      'A:doing medium 2',
      'A:doing medium',
      'A:doing low',
      'A:open low',
      'A:done low',
    ])
    expect(roots[0].text()).not.toContain('B:doing low')
    expect(roots[1].find('.todo-children').exists()).toBe(false)
    expect(roots[0].find('.todo-item').classes()).not.toContain('in-progress')
    expect(roots[0].find('.todo-item').classes()).not.toContain('completed')
    wrapper.unmount()
  })

  it('uses the same parent-relative ordering for children of a completed or in-progress parent', async () => {
    const wrapper = mountPanel([
      todo('doing parent', { status: 'in-progress', priority: 'high' }),
      todo('completed parent', { status: 'completed', priority: 'low' }),
      todo('doing child open', { parentId: 'doing parent', status: 'pending', priority: 'medium' }),
      todo('doing child doing', { parentId: 'doing parent', status: 'in-progress', priority: 'low' }),
      todo('done child open', { parentId: 'completed parent', status: 'pending' }),
      todo('done child done', { parentId: 'completed parent', status: 'completed', priority: 'high' }),
    ])

    const roots = wrapper.findAll('.todo-list > .todo-branch')
    expect(roots).toHaveLength(2)

    for (const root of roots)
      await root.find('.toggle-btn').trigger('click')

    const first = roots[0].findAll(':scope > .todo-children > .todo-branch > .todo-item > .checkbox-wrap')
    expect(first.map(node => node.attributes('data-status'))).toEqual(['in-progress', 'pending'])
    const second = roots[1].findAll(':scope > .todo-children > .todo-branch > .todo-item > .checkbox-wrap')
    expect(second.map(node => node.attributes('data-status'))).toEqual(['pending', 'completed'])
    wrapper.unmount()
  })

  it('keeps rows in their parent when priority is changed in place', async () => {
    const wrapper = mountPanel([
      todo('parent'),
      todo('low', { parentId: 'parent', priority: 'low', createdAt: 100 }),
      todo('high', { parentId: 'parent', priority: 'high', createdAt: 200 }),
    ])
    await wrapper.find('.toggle-btn').trigger('click')
    await wrapper.setProps({
      todos: [
        todo('parent'),
        todo('low', { parentId: 'parent', priority: 'high', createdAt: 100 }),
        todo('high', { parentId: 'parent', priority: 'high', createdAt: 200 }),
      ],
    })

    const titles = wrapper.findAll('.todo-children > .todo-branch .todo-title').map(node => node.text())
    expect(titles).toEqual(['low', 'high'])
  })
})
