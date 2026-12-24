import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'

import zhCN from '@/locales/zh-CN.json'
import { useTodoStore } from '@/plugins/todo'

import Todo from './index.vue'

// antdv loads its date picker (a Vite-only extensionless dayjs import) in Vitest.
// Exercise the real Switch in the browser QA script; keep this unit focused on binding.
vi.mock('antdv-next', async () => {
  const { h } = await import('vue')
  return {
    Switch: {
      props: { checked: Boolean },
      emits: ['change'],
      setup(props, { emit }) {
        return () => h('button', {
          'aria-checked': String(props.checked),
          'role': 'switch',
          'onClick': () => emit('change', !props.checked),
        }, String(props.checked))
      },
    },
  }
})

async function mountCheck() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const i18n = createI18n({
    legacy: false,
    locale: 'zh-CN',
    missingWarn: false,
    fallbackWarn: false,
    messages: { 'zh-CN': zhCN },
  })
  const wrapper = mount(Todo, {
    global: {
      plugins: [pinia, i18n],
      stubs: {
        ProList: { props: ['title'], template: '<section><h2>{{ title }}</h2><slot /></section>' },
        ProListItem: { props: ['title', 'description'], template: '<div><strong>{{ title }}</strong><p>{{ description }}</p><slot /></div>' },
      },
    },
  })
  return { wrapper, todoStore: useTodoStore() }
}

describe('todo preference', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders the default-on switch and toggles the persisted store preference', async () => {
    const { wrapper, todoStore } = await mountCheck()
    const toggle = wrapper.find('[role="switch"]')

    expect(wrapper.text()).toContain('待办设置')
    expect(wrapper.text()).toContain('自动勾选母待办')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(todoStore.autoCompleteParents).toBe(true)

    await toggle.trigger('click')
    expect(toggle.attributes('aria-checked')).toBe('false')
    expect(todoStore.autoCompleteParents).toBe(false)

    await toggle.trigger('click')
    expect(todoStore.autoCompleteParents).toBe(true)
    wrapper.unmount()
  })
})
