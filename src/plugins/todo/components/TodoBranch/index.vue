<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Todo, TodoPriority } from '@/plugins/todo'

import { TODO_MAX_DEPTH, todoChildren, todoDepth } from '@/plugins/todo/utils/tree'

import TodoForm from '../TodoForm/index.vue'
import TodoItem from '../TodoItem/index.vue'

defineOptions({ name: 'TodoBranch' })

const { todo, todos } = defineProps<{
  todo: Todo
  todos: Todo[]
}>()

const emit = defineEmits<{
  changePriority: [id: string, priority: TodoPriority]
  createChild: [parentId: string, title: string, dueDate: number | undefined, priority: TodoPriority]
  remove: [id: string]
  toggle: [id: string]
}>()

const { t } = useI18n()
const expanded = ref(false)
const addingChild = ref(false)
const children = computed(() => todoChildren(todos, todo.id))
const canAddChild = computed(() => todoDepth(todos, todo.id) < TODO_MAX_DEPTH)
const canExpand = computed(() => canAddChild.value || children.value.length > 0)
const childrenId = computed(() => `todo-children-${todo.id}`)
const addFocusTick = ref(0)

function toggleExpanded() {
  expanded.value = !expanded.value
  if (!expanded.value)
    addingChild.value = false
}

function openChildForm() {
  addingChild.value = true
  addFocusTick.value++
}

function handleCreateChild(title: string, dueDate: number | undefined, priority: TodoPriority) {
  emit('createChild', todo.id, title, dueDate, priority)
  addingChild.value = false
}
</script>

<template>
  <div class="todo-branch">
    <TodoItem
      :can-expand="canExpand"
      :expanded="expanded"
      :todo="todo"
      @change-priority="(id, priority) => emit('changePriority', id, priority)"
      @remove="emit('remove', $event)"
      @toggle="emit('toggle', $event)"
      @toggle-expand="toggleExpanded"
    />
    <div
      v-if="expanded"
      :id="childrenId"
      class="todo-children"
    >
      <TodoBranch
        v-for="child in children"
        :key="child.id"
        :todo="child"
        :todos="todos"
        @change-priority="(id, priority) => emit('changePriority', id, priority)"
        @create-child="(parentId, title, dueDate, priority) => emit('createChild', parentId, title, dueDate, priority)"
        @remove="emit('remove', $event)"
        @toggle="emit('toggle', $event)"
      />
      <button
        v-if="canAddChild && !addingChild"
        class="child-add-btn"
        type="button"
        @click="openChildForm"
      >
        <span class="add-plus">＋</span> {{ t('plugins.todo.labels.addChildTodoButton') }}
      </button>
      <TodoForm
        v-if="addingChild && canAddChild"
        :key="addFocusTick"
        class="child-add-form"
        :parent="todo"
        @cancel="addingChild = false"
        @submit="handleCreateChild"
      />
    </div>
  </div>
</template>

<style scoped>
.todo-branch {
  min-width: 0;
}

.todo-children {
  margin-left: 21px;
  padding-left: 7px;
  border-left: 1px dashed color-mix(in srgb, var(--pink) 60%, transparent);
}

.child-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: 3px 0 4px 10px;
  padding: 5px 8px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--ink-soft);
  font: 600 13px inherit;
  cursor: pointer;
  transition:
    color 0.2s,
    background 0.2s;
}

.child-add-btn:hover {
  color: var(--pink-deep);
  background: color-mix(in srgb, var(--pink) 10%, transparent);
}

.add-plus {
  font-size: 16px;
  line-height: 1;
}

.child-add-form {
  padding: 10px 8px 12px 0;
}
</style>
