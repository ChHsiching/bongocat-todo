import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

import type { Todo } from '@/plugins/todo'

import zhCN from '@/locales/zh-CN.json'

import TodoPanel from './index.vue'

export function todo(id: string, overrides: Partial<Todo> = {}): Todo {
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

export function mountPanel(todos: Todo[]) {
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
