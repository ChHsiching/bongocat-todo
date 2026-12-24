<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Todo, TodoPriority } from '@/plugins/todo'

import { nextPriority } from '@/plugins/todo/utils/priority'

import HandCheckbox from '../HandCheckbox/index.vue'
import HandClock from '../HandClock/index.vue'
import InkDot from '../InkDot/index.vue'

const { todo, expanded = false, canExpand = false } = defineProps<{
  todo: Todo
  expanded?: boolean
  canExpand?: boolean
}>()

const emit = defineEmits<{
  changePriority: [id: string, priority: TodoPriority]
  remove: [id: string]
  toggle: [id: string]
  toggleExpand: []
}>()

const { t } = useI18n()

const statusLabel = computed(() => {
  switch (todo.status) {
    case 'in-progress':
      return t('plugins.todo.labels.statusInProgress')
    case 'completed':
      return t('plugins.todo.labels.statusCompleted')
    case 'pending':
    default:
      return t('plugins.todo.labels.statusPending')
  }
})

function toggle(event: Event) {
  const checkbox = event.currentTarget as HTMLElement
  const focused = document.activeElement === checkbox
  emit('toggle', todo.id)

  // Moving a focused row in the DOM can leave keyboard focus on the document.
  if (focused) {
    nextTick(() => {
      if (document.activeElement === document.body)
        checkbox.focus()
    })
  }
}

const priorityLabel = computed(() => {
  switch (todo.priority) {
    case 'high':
      return t('plugins.todo.labels.priorityHigh')
    case 'low':
      return t('plugins.todo.labels.priorityLow')
    case 'medium':
    default:
      return t('plugins.todo.labels.priorityMedium')
  }
})

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

const dueLabel = computed<null | string>(() => {
  if (!todo.dueDate)
    return null

  const due = new Date(todo.dueDate)
  const hm = `${pad2(due.getHours())}:${pad2(due.getMinutes())}`
  const md = `${due.getMonth() + 1}/${due.getDate()}`

  const now = Date.now()
  const overdue = todo.dueDate < now

  if (overdue) {
    const today = startOfDay(now)
    const dueDay = startOfDay(todo.dueDate)
    return dueDay < today
      ? `${t('plugins.todo.labels.dueOverdueShort')} ${md} ${hm}`
      : `${t('plugins.todo.labels.dueOverdueShort')} ${hm}`
  }

  const today = startOfDay(now)
  const dueDay = startOfDay(todo.dueDate)
  const diffDays = Math.round((dueDay - today) / 86400000)

  if (diffDays === 0)
    return `${t('plugins.todo.labels.dueTodayShort')} ${hm}`
  if (diffDays === 1)
    return `${t('plugins.todo.labels.dueTomorrow')} ${hm}`
  return `${md} ${hm}`
})

/** Due today: blue "today" hint; the red overdue warning is flagged separately by isOverdue. */
const isUrgent = computed(() => {
  if (!todo.dueDate)
    return false
  return startOfDay(todo.dueDate) === startOfDay(Date.now())
})

const isOverdue = computed(() => {
  if (!todo.dueDate)
    return false
  return todo.dueDate < Date.now()
})

function cyclePriority() {
  emit('changePriority', todo.id, nextPriority(todo.priority))
}

function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
</script>

<template>
  <div
    class="todo-item"
    :class="todo.status"
  >
    <button
      v-if="canExpand"
      :aria-controls="`todo-children-${todo.id}`"
      :aria-expanded="expanded"
      :aria-label="expanded ? t('plugins.todo.labels.collapseChildren') : t('plugins.todo.labels.expandChildren')"
      class="toggle-btn"
      :class="{ expanded }"
      :title="expanded ? t('plugins.todo.labels.collapseChildren') : t('plugins.todo.labels.expandChildren')"
      type="button"
      @click="emit('toggleExpand')"
    >
      <svg
        fill="none"
        height="12"
        viewBox="0 0 12 12"
        width="12"
      >
        <path
          d="M 3 4 Q 6 7 9 4"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.8"
        />
      </svg>
    </button>
    <div
      :aria-description="t('plugins.todo.labels.checkboxHint', { status: statusLabel })"
      :aria-label="`${statusLabel}: ${todo.title}`"
      class="checkbox-wrap"
      :data-status="todo.status"
      role="button"
      tabindex="0"
      :title="`${statusLabel} · ${t('plugins.todo.labels.checkboxCycleHint')}`"
      @click="toggle"
      @keydown.enter.prevent="toggle"
      @keydown.space.prevent="toggle"
    >
      <HandCheckbox :status="todo.status" />
    </div>

    <div class="todo-main">
      <div class="todo-title">
        {{ todo.title }}
      </div>

      <div class="todo-meta">
        <span
          class="pri"
          :class="todo.priority"
        >
          <InkDot
            :clickable="todo.status !== 'completed'"
            :priority="todo.priority"
            @click="todo.status !== 'completed' && cyclePriority()"
          />
          {{ priorityLabel }}
        </span>

        <span
          v-if="dueLabel"
          class="due"
          :class="{ 'urgent': todo.status !== 'completed' && isOverdue, 'due-soon': todo.status !== 'completed' && isUrgent && !isOverdue }"
        >
          <HandClock :urgent="todo.status !== 'completed' && isOverdue" />
          {{ dueLabel }}
        </span>
      </div>
    </div>

    <button
      class="remove-btn"
      :title="t('plugins.todo.labels.deleteButton')"
      type="button"
      @click="emit('remove', todo.id)"
    >
      <svg
        fill="none"
        height="16"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        viewBox="0 0 24 24"
        width="16"
      >
        <path d="M 4 7 Q 8 6.5 12 7 Q 16 7.5 20 7" />
        <path d="M 10 5 Q 12 4 14 5" />
        <path d="M 6 8 Q 5.5 8 5.7 9 L 7 19 Q 7.2 20 8.2 20 L 15.8 20 Q 16.8 20 17 19 L 18.3 9 Q 18.5 8 18 8" />
        <path d="M 10 11 Q 9.8 14 9.5 17" />
        <path d="M 14 11 Q 14.2 14 14.5 17" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.todo-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 10px;
  position: relative;
  cursor: pointer;
  border-radius: 14px;
  transition: background 0.2s;
}

.todo-item:hover {
  background: color-mix(in srgb, var(--pink) 8%, transparent);
}

.checkbox-wrap {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  margin-top: 2px;
  cursor: pointer;
}

.toggle-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 24px;
  margin-top: 2px;
  margin-left: -5px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--ink-soft);
  cursor: pointer;
  transition:
    color 0.2s,
    background 0.2s;
}

.toggle-btn:hover {
  color: var(--pink-deep);
  background: color-mix(in srgb, var(--pink) 14%, transparent);
}

.toggle-btn svg {
  transition: transform 0.16s;
}

.toggle-btn.expanded svg {
  transform: rotate(180deg);
}

.todo-main {
  flex: 1;
  min-width: 0;
}

.todo-title {
  font-size: 17px;
  line-height: 1.6;
  word-break: break-word;
  font-weight: 700;
  color: var(--ink);
}

.todo-item.completed .todo-title {
  color: var(--ink-faint);
  text-decoration: line-through;
  text-decoration-color: var(--ink-faint);
}

.todo-title {
  transition: color 0.2s;
}

.todo-item.in-progress .todo-title {
  color: var(--ink-soft);
}

.todo-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 6px;
  font-size: 13px;
}

.pri {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
}

.pri.high {
  color: var(--red-ink);
}

.pri.medium {
  color: var(--orange);
}

.pri.low {
  color: var(--blue);
}

.due {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--ink-soft);
  font-weight: 600;
}

.due.due-soon {
  color: var(--blue);
}

.due.urgent {
  color: var(--red-ink);
}

.remove-btn {
  flex-shrink: 0;
  margin-top: 4px;
  padding: 2px;
  background: none;
  border: none;
  color: var(--ink-faint);
  cursor: pointer;
  opacity: 0;
  transition:
    color 0.2s,
    opacity 0.2s;
  font-family: inherit;
}

.todo-item:hover .remove-btn {
  opacity: 1;
}

.remove-btn:hover {
  color: var(--red-ink);
}
</style>
