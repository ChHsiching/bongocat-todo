import { describe, expect, it } from 'vitest'

import { mountPanel, todo } from './fixtures'

describe('todoPanel status sections and ordering', () => {
  it('omits empty sections and counts only pending root tasks', async () => {
    const tasks = [
      todo('done', { status: 'completed' }),
      todo('open'),
      todo('subtask', { parentId: 'open' }),
    ]
    const wrapper = mountPanel(tasks)
    const labels = () => wrapper.findAll('.section-label').map(node => node.text())

    expect(labels()).toEqual(['待办 · 1', '已完成'])
    await wrapper.setProps({ todos: [...tasks, todo('doing', { status: 'in-progress' })] })
    expect(labels()).toEqual(['进行中', '待办 · 1', '已完成'])
    wrapper.unmount()
  })

  it('keeps children together under each parent across status sections', async () => {
    const wrapper = mountPanel([
      todo('doing', { status: 'in-progress' }),
      todo('done', { status: 'completed' }),
      todo('A pending', { parentId: 'doing' }),
      todo('B completed', { parentId: 'done', status: 'completed' }),
      todo('B pending', { parentId: 'done' }),
      todo('A in progress', { parentId: 'doing', status: 'in-progress' }),
    ])

    for (const button of wrapper.findAll('[aria-label="展开子待办"]'))
      await button.trigger('click')

    expect(wrapper.findAll('.todo-title').map(node => node.text())).toEqual([
      'doing',
      'A in progress',
      'A pending',
      'done',
      'B pending',
      'B completed',
    ])
    wrapper.unmount()
  })

  it('reorders siblings in place without collapsing the branch', async () => {
    const parent = todo('parent')
    const first = todo('first', { parentId: parent.id, priority: 'low', createdAt: 100 })
    const second = todo('second', { parentId: parent.id, priority: 'high', createdAt: 200 })
    const wrapper = mountPanel([parent, first, second])
    const titles = () => wrapper.findAll('.todo-title').map(node => node.text())

    await wrapper.get('[aria-label="展开子待办"]').trigger('click')
    expect(titles()).toEqual(['parent', 'second', 'first'])
    await wrapper.setProps({ todos: [parent, { ...first, priority: 'high' }, second] })
    expect(titles()).toEqual(['parent', 'first', 'second'])
    wrapper.unmount()
  })
})
