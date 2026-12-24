<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import ProListItem from '@/components/pro-list-item/index.vue'
import ProList from '@/components/pro-list/index.vue'
import { useTodoStore } from '@/plugins/todo'

const { t } = useI18n()
const todoStore = useTodoStore()

function handleAutoCompleteChange(enabled: boolean) {
  todoStore.setAutoCompleteParents(enabled)
}
</script>

<template>
  <ProList :title="t('plugins.todo.labels.preferenceTitle')">
    <ProListItem
      :description="t('plugins.todo.labels.autoCompleteDescription')"
      :title="t('plugins.todo.labels.autoCompleteTitle')"
    >
      <button
        :aria-checked="todoStore.autoCompleteParents"
        :aria-label="t('plugins.todo.labels.autoCompleteTitle')"
        class="todo-switch"
        role="switch"
        type="button"
        @click="handleAutoCompleteChange(!todoStore.autoCompleteParents)"
      >
        <span class="switch-knob" />
      </button>
    </ProListItem>
  </ProList>
</template>

<style scoped>
.todo-switch {
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 24px;
  padding: 0;
  border: 1px solid #f5c9c3;
  border-radius: 999px;
  background: #fcebe7;
  cursor: pointer;
  transition:
    background 0.2s,
    border-color 0.2s;
}

.switch-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #e88880;
  transition:
    transform 0.2s,
    background 0.2s;
}

.todo-switch[aria-checked='true'] {
  border-color: #e88880;
  background: #f4a8a0;
}

.todo-switch[aria-checked='true'] .switch-knob {
  background: #fff;
  transform: translateX(20px);
}

.todo-switch:focus-visible {
  outline: 2px solid #f4a8a0;
  outline-offset: 3px;
}
</style>
