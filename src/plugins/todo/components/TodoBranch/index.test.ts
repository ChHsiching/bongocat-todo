import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'

import zhCN from '@/locales/zh-CN.json'

import TodoPanel from '../TodoPanel/index.vue'

function mountPanel(todos: any[], children: Record<string, any> = {}) {
  const i18n = createI18n({
    legacy: false,
    locale: 'zh-CN',
    messages: { 'zh-CN': zhCN },
  })
  return mount(TodoPanel, {
    props: { todos },
    global: {
      plugins: [i18n],
      stubs: { PaperPanel: { template: '<div><slot /></div>' } },
    },
    attachTo: document.body,
    ...children,
  })
}

function todo(id: string, overrides: Record<string, any> = {}) {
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

    expect(wrapper.emitted('createChild')).toEqual([[
      'Parent',
      'Book tickets',
      due,
      'low',
    ]])
    expect(wrapper.emitted('create')).toBeUndefined()
    expect(wrapper.find('.child-add-form').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignores an empty draft', async () => {
    const wrapper = mountPanel([todo('Parent')])
    await wrapper.find('[aria-label="展开子待办"]').trigger('click')
    await wrapper.find('.child-add-btn').trigger('click')
    await wrapper.find('.child-add-form .add-input').setValue('   ')
    await wrapper.find('.child-add-form .confirm-btn').trigger('click')

    expect(wrapper.emitted('createChild')).toBeUndefined()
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

    const roots = wrapper.findAll('.todo-list > .todo-branch')
    expect(roots).toHaveLength(2)
    expect(wrapper.find('.todo-children').exists()).toBe(false)

    await roots[0].find('[aria-label="展开子待办"]').trigger('click')
    expect(roots[0].text()).toContain('Child A1')
    expect(roots[0].text()).not.toContain('Child B1')
    expect(roots[0].text()).not.toContain('Grandchild A1a')
    expect(roots[1].find('.todo-children').exists()).toBe(false)

    const child = roots[0].find('.todo-children > .todo-branch')
    await child.find('[aria-label="展开子待办"]').trigger('click')
    expect(child.text()).toContain('Grandchild A1a')
    expect(roots[0].text()).not.toContain('Parent B')
    wrapper.unmount()
  })

  it('offers no add button at the fourth level, but still shows existing children', async () => {
    const wrapper = mountPanel([
      todo('L1'),
      todo('L2', { parentId: 'L1' }),
      todo('L3', { parentId: 'L2' }),
      todo('L4', { parentId: 'L3' }),
      todo('L4 child?', { parentId: 'L4' }),
    ])

    let branch = wrapper.find('.todo-list > .todo-branch')
    await branch.find('[aria-label="展开子待办"]').trigger('click')

    for (let level = 1; level < 4; level++) {
      branch = branch.find(':scope > .todo-children > .todo-branch')
      await branch.find('[aria-label="展开子待办"]').trigger('click')
    }

    expect(branch.text()).toContain('L4')
    expect(branch.text()).toContain('L4 child?')
    expect(branch.find('.child-add-btn').exists()).toBe(false)
    expect(branch.find('.add-input').exists()).toBe(false)
    wrapper.unmount()
  })
})
