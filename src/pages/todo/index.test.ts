import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'

import zhCN from '@/locales/zh-CN.json'
import { useTodoStore } from '@/plugins/todo'

import TodoPage from './index.vue'

const windowSize = vi.hoisted(() => ({ width: 380, height: 560 }))
vi.mock('@tauri-apps/api/webviewWindow', () => ({
  getCurrentWebviewWindow: () => ({
    setTitle: vi.fn(),
    outerSize: async () => windowSize,
    onResized: vi.fn(),
  }),
}))
vi.mock('@/composables/useTauriListen', () => ({ useTauriListen: vi.fn() }))
vi.mock('@/components/ResizeHandles/index.vue', () => ({ default: { template: '<div />' } }))

let unmount: () => void
afterEach(() => {
  unmount?.()
  windowSize.height = 560
})

function setup() {
  const pinia = createPinia()
  const store = useTodoStore(pinia)
  store.createTodo({ title: 'Other task' }, 'dev', 100)
  const parent = store.createTodo({ title: 'Publish' }, 'dev', 200)!
  const i18n = createI18n({ legacy: false, locale: 'zh-CN', messages: { 'zh-CN': zhCN } })
  const page = mount(TodoPage, { attachTo: document.body, global: { plugins: [pinia, i18n] } })
  unmount = () => page.unmount()
  return { page, store, parent }
}

function composingKey(key: string) {
  return new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true })
}

it.each(['Enter', 'Escape'])('leaves %s to the IME while entering a subtask', async (key) => {
  const { page, store, parent } = setup()
  await page.findAll('[aria-label="展开子待办"]')[1]!.trigger('click')
  await page.get('.child-add-btn').trigger('click')
  const input = page.get('.add-input')
  await input.setValue('剪辑')
  const event = composingKey(key)
  input.element.dispatchEvent(event)
  await flushPromises()

  expect(store.visibleTodos).toHaveLength(2)
  expect(page.get<HTMLInputElement>('.add-input').element.value).toBe('剪辑')
  expect(event.defaultPrevented).toBe(false)

  await input.setValue('剪辑视频')
  await input.trigger('keydown', { key: 'Enter' })
  expect(store.visibleTodos).toHaveLength(3)
  expect(store.visibleTodos[2]).toMatchObject({ title: '剪辑视频', parentId: parent.id })
})

it('submits a root draft from the date field only after composition ends', async () => {
  const { page, store } = setup()
  await page.get('.add-btn').trigger('click')
  await page.get('.add-input').setValue('  New task  ')
  const date = page.get('.num-input')
  date.element.dispatchEvent(composingKey('Enter'))
  expect(store.visibleTodos).toHaveLength(2)
  await date.trigger('keydown', { key: 'Enter' })
  expect(store.visibleTodos).toHaveLength(3)
  expect(store.visibleTodos[2]).toMatchObject({ title: 'New task', status: 'pending' })
  expect(store.visibleTodos[2]!.parentId).toBeUndefined()
})

it('submits quick add only after composition ends', async () => {
  windowSize.height = 130
  const { page, store } = setup()
  await flushPromises()
  const input = page.get('.title-input')
  await input.setValue('Quick task')
  input.element.dispatchEvent(composingKey('Enter'))
  expect(store.visibleTodos).toHaveLength(2)
  await input.trigger('keydown', { key: 'Enter' })
  expect(store.visibleTodos).toHaveLength(3)
  expect(store.visibleTodos[2]).toMatchObject({ title: 'Quick task', status: 'pending' })
  expect(store.visibleTodos[2]!.parentId).toBeUndefined()
})

it('preserves the child draft when the parent changes sections and submits it once', async () => {
  const { page, store, parent } = setup()
  const row = page.findAll('.todo-branch')[1]!
  await row.get('.toggle-btn').trigger('click')
  await row.get('.child-add-btn').trigger('click')
  await row.get('.add-input').setValue('Design cover')
  await row.get('[aria-label="高"]').trigger('click')
  await row.get('.checkbox-wrap').trigger('click')
  expect(parent.status).toBe('in-progress')
  expect(page.get('.todo-title').text()).toBe('Publish')
  expect((page.get('.child-add-form .add-input').element as HTMLInputElement).value).toBe('Design cover')
  await page.get('.child-add-form .confirm-btn').trigger('click')
  expect(store.visibleTodos).toHaveLength(3)
  expect(store.visibleTodos[2]).toMatchObject({ parentId: parent.id, title: 'Design cover', priority: 'high' })
  expect(page.get('.todo-children .todo-title').text()).toBe('Design cover')
  expect(page.find('.child-add-form').exists()).toBe(false)
})

it('keeps keyboard focus and announces the current state after the row moves', async () => {
  const { page, parent } = setup()
  const checkbox = page.findAll('.checkbox-wrap')[1]!
  const button = checkbox.element as HTMLElement
  button.focus()
  await checkbox.trigger('keydown', { key: 'Enter' })
  expect(parent.status).toBe('in-progress')
  const moved = page.get('.checkbox-wrap')
  expect(document.activeElement).toBe(moved.element)
  expect(moved.attributes('aria-description')).toContain('当前：进行中')
  await moved.trigger('keydown', { key: ' ' })
  expect(parent.status).toBe('completed')
  expect(document.activeElement).toBe(page.findAll('.checkbox-wrap')[1]!.element)
})
