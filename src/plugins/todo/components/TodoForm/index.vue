<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Todo, TodoDraft, TodoPriority } from '@/plugins/todo'

import { runInputShortcut } from '@/plugins/todo/utils/input'

import HandDateInput from '../HandDateInput/index.vue'
import PriorityPicker from '../PriorityPicker/index.vue'

const props = defineProps<{
  parent?: Todo
}>()

const emit = defineEmits<{
  cancel: []
  submit: [draft: TodoDraft]
}>()

const { t } = useI18n()

const newTitle = ref('')
const newPriority = ref<TodoPriority>(props.parent?.priority ?? 'medium')
const newDueDate = ref<number | undefined>(props.parent?.dueDate)
const addInputEl = ref<HTMLInputElement | null>(null)

onMounted(async () => {
  await nextTick()
  addInputEl.value?.focus()
})

function submit() {
  const title = newTitle.value.trim()
  if (!title)
    return
  emit('submit', { title, parentId: props.parent?.id, dueDate: newDueDate.value, priority: newPriority.value })
}

function focusTitle() {
  addInputEl.value?.focus()
}
</script>

<template>
  <div class="add-form">
    <input
      ref="addInputEl"
      v-model="newTitle"
      class="add-input"
      :placeholder="parent ? t('plugins.todo.labels.addChildTodoPlaceholder') : t('plugins.todo.labels.addTodoPlaceholder')"
      type="text"
      @keydown.enter="runInputShortcut($event, submit)"
      @keydown.esc="runInputShortcut($event, () => emit('cancel'))"
    >
    <div class="add-controls">
      <PriorityPicker v-model="newPriority" />
      <HandDateInput
        :initial-due-date="parent?.dueDate"
        @change="newDueDate = $event"
        @enter="newTitle.trim() ? submit() : focusTitle()"
      />
    </div>
    <div class="add-actions">
      <button
        class="confirm-btn"
        type="button"
        @click="submit"
      >
        {{ t('plugins.todo.labels.confirmAddButton') }}
      </button>
      <button
        class="cancel-btn"
        type="button"
        @click="emit('cancel')"
      >
        {{ t('plugins.todo.labels.cancelAddButton') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.add-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.add-input {
  width: 100%;
  padding: 10px 14px;
  background: color-mix(in srgb, var(--pink) 8%, var(--paper));
  border: none;
  outline: none;
  border-radius: 12px;
  font-family: inherit;
  font-size: 16px;
  font-weight: 600;
  color: var(--ink);
  box-sizing: border-box;
}

.add-input::placeholder {
  color: var(--ink-faint);
}

.add-input:focus {
  background: color-mix(in srgb, var(--pink) 14%, var(--paper));
}

.add-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.add-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.confirm-btn,
.cancel-btn {
  padding: 6px 16px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  transition: color 0.2s;
}

.confirm-btn {
  color: var(--pink-deep);
}

.confirm-btn:hover {
  color: var(--red-ink);
}

.cancel-btn {
  color: var(--ink-faint);
}

.cancel-btn:hover {
  color: var(--ink-soft);
}
</style>
