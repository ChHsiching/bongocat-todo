<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Todo, TodoPriority } from '@/plugins/todo'

import { compareTodos } from '@/plugins/todo/utils/tree'

import PaperPanel from '../PaperPanel/index.vue'
import PawLogo from '../PawLogo/index.vue'
import TodoBranch from '../TodoBranch/index.vue'
import TodoForm from '../TodoForm/index.vue'
import WaveDivider from '../WaveDivider/index.vue'

const { todos } = defineProps<{
  todos: Todo[]
}>()

const emit = defineEmits<{
  changePriority: [id: string, priority: TodoPriority]
  close: []
  create: [title: string, dueDate: number | undefined, priority: TodoPriority]
  createChild: [parentId: string, title: string, dueDate: number | undefined, priority: TodoPriority]
  remove: [id: string]
  toggle: [id: string]
}>()

const { t } = useI18n()

const activeTodos = computed(() => todos.filter(todo => !todo.parentId && todo.deletedAt === undefined && todo.status !== 'completed').sort(compareTodos))
const progressTodos = computed(() => activeTodos.value.filter(todo => todo.status === 'in-progress'))
const pendingTodos = computed(() => activeTodos.value.filter(todo => todo.status === 'pending'))
const completedTodos = computed(() => todos.filter(todo => !todo.parentId && todo.deletedAt === undefined && todo.status === 'completed').sort(compareTodos))
const sections = computed(() => [
  { key: 'in-progress', todos: progressTodos.value, label: t('plugins.todo.labels.sectionInProgress') },
  { key: 'pending', todos: pendingTodos.value, label: t('plugins.todo.labels.sectionPending') },
  { key: 'completed', todos: completedTodos.value, label: t('plugins.todo.labels.sectionCompleted') },
])

const showAddInput = ref(false)
const addFormKey = ref(0)

function handleAdd(title: string, dueDate: number | undefined, priority: TodoPriority) {
  emit('create', title, dueDate, priority)
  showAddInput.value = false
}

function openAddForm() {
  addFormKey.value++
  showAddInput.value = true
}
</script>

<template>
  <PaperPanel>
    <div
      class="panel-header"
      data-tauri-drag-region
    >
      <div class="panel-title-row">
        <PawLogo />
        <span class="panel-title">{{ t('plugins.todo.labels.windowTitle') }}</span>
      </div>
      <button
        class="panel-close"
        :title="t('plugins.todo.labels.closeButton')"
        type="button"
        @click="emit('close')"
      >
        <svg
          fill="none"
          height="22"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="2.5"
          viewBox="0 0 24 24"
          width="22"
        >
          <path d="M 6 6 Q 9.5 13 19 19" />
          <path d="M 18 6 Q 8.5 10 5 18" />
        </svg>
      </button>
    </div>

    <div class="panel-scroll">
      <template
        v-for="section in sections"
        :key="section.key"
      >
        <div
          v-if="section.todos.length"
          class="section-label"
          :data-section="section.key"
        >
          <span>{{ section.label }}<template v-if="section.key === 'pending'"> · {{ section.todos.length }}</template></span>
          <WaveDivider />
        </div>

        <div
          v-if="section.todos.length"
          class="todo-list"
        >
          <TodoBranch
            v-for="todo in section.todos"
            :key="todo.id"
            :todo="todo"
            :todos="todos"
            @change-priority="(id, priority) => emit('changePriority', id, priority)"
            @create-child="(parentId, title, dueDate, priority) => emit('createChild', parentId, title, dueDate, priority)"
            @remove="emit('remove', $event)"
            @toggle="emit('toggle', $event)"
          />
        </div>
      </template>

      <div
        v-if="!activeTodos.length && !completedTodos.length"
        class="empty-hint"
      >
        {{ t('plugins.todo.labels.emptyHint') }}
      </div>
    </div>

    <div
      class="panel-footer"
      data-tauri-drag-region
    >
      <TodoForm
        v-if="showAddInput"
        :key="addFormKey"
        @cancel="showAddInput = false"
        @submit="handleAdd"
      />
      <button
        v-else
        class="add-btn"
        type="button"
        @click="openAddForm"
      >
        ＋ {{ t('plugins.todo.labels.addTodoButton') }}
      </button>
    </div>
  </PaperPanel>
</template>

<style scoped>
.panel-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.panel-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  pointer-events: none;
}

.panel-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
}

.panel-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-right: 8px;
  padding: 0;
  background: none;
  border: none;
  color: var(--ink-faint);
  cursor: pointer;
  transition: color 0.2s;
  font-family: inherit;
}

.panel-close:hover {
  color: var(--ink);
}

.section-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 18px 0 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-soft);
}

.section-label:first-of-type {
  margin-top: 0;
}

.todo-list {
  display: flex;
  flex-direction: column;
}

.panel-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  /* Hide the scrollbar (webkit + firefox) */
  scrollbar-width: none;
}

.panel-scroll::-webkit-scrollbar {
  display: none;
}

.empty-hint {
  padding: 32px 0;
  text-align: center;
  font-size: 14px;
  color: var(--ink-faint);
}

.panel-footer {
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  margin-top: 18px;
}

.add-btn {
  padding: 12px 28px;
  background: transparent;
  border: none;
  color: var(--ink-soft);
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  font-family: inherit;
  transition: color 0.2s;
}

.add-btn:hover {
  color: var(--pink-deep);
}
</style>
