import { describe, expect, it } from 'vitest'

import { mountPanel, todo } from '../TodoPanel/fixtures'

describe('todoPanel hierarchy', () => {
  it('starts collapsed, shows the add-child action after expanding, and hides the old draft again when collapsed', async () => {
    const wrapper = mountPanel([todo('Parent')])

    expect(wrapper.find('.todo-children').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('新建子待办')
    expect(wrapper.find('.add-input').exists()).toBe(false)

    await wrapper.find('[aria-label="展开子待办"]').trigger('click')
    expect(wrapper.find('.todo-children').exists()).toBe(true)
    expect(wrapper.text()).toContain('新建子待办')
    expect(wrapper.find('.add-input').exists()).toBe(false)

    await wrapper.find('.child-add-btn').trigger('click')
    expect(wrapper.find('.child-add-form .add-input').exists()).toBe(true)

    await wrapper.find('[aria-label="折叠子待办"]').trigger('click')
    expect(wrapper.find('.todo-children').exists()).toBe(false)
    expect(wrapper.find('.child-add-form').exists()).toBe(false)

    await wrapper.find('[aria-label="展开子待办"]').trigger('click')
    expect(wrapper.find('.child-add-form').exists()).toBe(false)
    wrapper.unmount()
  })

  it('prefills priority and due date in the child form and emits them with the trimmed title', async () => {
    const due = new Date(2028, 3, 5, 11, 42).getTime()
    const wrapper = mountPanel([todo('Parent', { priority: 'high', dueDate: due })])

    await wrapper.find('[aria-label="展开子待办"]').trigger('click')
    await wrapper.find('.child-add-btn').trigger('click')
    const form = wrapper.find('.child-add-form')

    expect(form.find('[aria-checked="true"]').attributes('aria-label')).toBe('高')
    const dateValues = form.findAll('.num-input').map(input => (input.element as HTMLInputElement).value)
    expect(dateValues).toEqual(['2028', '4', '5', '11', '42'])

    await form.find('.add-input').setValue('  Book tickets  ')
    await form.find('[aria-label="低"]').trigger('click')
    await form.find('.confirm-btn').trigger('click')

    expect(wrapper.emitted('create')).toEqual([[{
      parentId: 'Parent',
      title: 'Book tickets',
      dueDate: due,
      priority: 'low',
    }]])
    expect(wrapper.find('.child-add-form').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignores an empty draft', async () => {
    const wrapper = mountPanel([todo('Parent')])
    await wrapper.find('[aria-label="展开子待办"]').trigger('click')
    await wrapper.find('.child-add-btn').trigger('click')
    await wrapper.find('.child-add-form .add-input').setValue('   ')
    await wrapper.find('.child-add-form .confirm-btn').trigger('click')

    expect(wrapper.emitted('create')).toBeUndefined()
    wrapper.unmount()
  })

  it('shows no orphan child in the root sections', async () => {
    const wrapper = mountPanel([
      todo('Child', { parentId: 'Parent' }),
      todo('Orphan', { parentId: 'Missing' }),
    ])

    expect(wrapper.findAll('.section-label')).toHaveLength(0)
    expect(wrapper.text()).not.toContain('Child')
    expect(wrapper.text()).not.toContain('Orphan')
    expect(wrapper.find('.todo-item').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps child subtrees within their own collapsed parent', async () => {
    const wrapper = mountPanel([
      todo('Parent A'),
      todo('Parent B'),
      todo('Child A1', { parentId: 'Parent A' }),
      todo('Child B1', { parentId: 'Parent B' }),
      todo('Grandchild A1a', { parentId: 'Child A1' }),
    ])

    const titles = () => wrapper.findAll('.todo-title').map(node => node.text())

    await wrapper.get('[aria-label="展开子待办"]').trigger('click')
    expect(titles()).toEqual(['Parent A', 'Child A1', 'Parent B'])
    await wrapper.get('[aria-label="展开子待办"]').trigger('click')
    expect(titles()).toEqual(['Parent A', 'Child A1', 'Grandchild A1a', 'Parent B'])
    wrapper.unmount()
  })

  it('only offers creation on the first three levels, even when deeper records exist', async () => {
    const wrapper = mountPanel([
      todo('L1'),
      todo('L2', { parentId: 'L1' }),
      todo('L3', { parentId: 'L2' }),
      todo('L4', { parentId: 'L3' }),
      todo('Existing subtask', { parentId: 'L4' }),
    ])

    for (let level = 1; level <= 4; level++) {
      await wrapper.get('[aria-label="展开子待办"]').trigger('click')
      expect(wrapper.findAll('.child-add-btn')).toHaveLength(Math.min(level, 3))
    }
    expect(wrapper.text()).toContain('Existing subtask')
    wrapper.unmount()
  })
})
