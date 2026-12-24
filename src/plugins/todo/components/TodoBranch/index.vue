<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Todo, TodoDraft, TodoPriority } from '@/plugins/todo'

import { TODO_MAX_DEPTH } from '@/plugins/todo/utils/tree'

import TodoForm from '../TodoForm/index.vue'
import TodoItem from '../TodoItem/index.vue'

defineOptions({ name: 'TodoBranch' })

const { todo, childrenByParent, depth = 1 } = defineProps<{
  todo: Todo
  childrenByParent: ReadonlyMap<string, Todo[]>
  depth?: number
}>()

const emit = defineEmits<{
  changePriority: [id: string, priority: TodoPriority]
  create: [draft: TodoDraft]
  remove: [id: string]
  toggle: [id: string]
}>()

const { t } = useI18n()
const expanded = ref(false)
const addingChild = ref(false)
const children = computed(() => childrenByParent.get(todo.id) ?? [])
const canAddChild = computed(() => depth < TODO_MAX_DEPTH)
const canExpand = computed(() => canAddChild.value || children.value.length > 0)
const childrenId = computed(() => `todo-children-${todo.id}`)

function toggleExpanded() {
  expanded.value = !expanded.value
  if (!expanded.value)
    addingChild.value = false
}

function handleCreateChild(draft: TodoDraft) {
  emit('create', draft)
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
        :children-by-parent="childrenByParent"
        :depth="depth + 1"
        :todo="child"
        @change-priority="(id, priority) => emit('changePriority', id, priority)"
        @create="emit('create', $event)"
        @remove="emit('remove', $event)"
        @toggle="emit('toggle', $event)"
      />
      <button
        v-if="canAddChild && !addingChild"
        class="child-add-btn"
        type="button"
        @click="addingChild = true"
      >
        <span class="add-plus">＋</span> {{ t('plugins.todo.labels.addChildTodoButton') }}
      </button>
      <TodoForm
        v-if="addingChild && canAddChild"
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
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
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
