<script setup lang="ts">
import type { TodoStatus } from '@/plugins/todo'

const { status = 'pending' } = defineProps<{
  status?: TodoStatus
}>()
</script>

<template>
  <svg
    class="hand-checkbox"
    :data-status="status"
    viewBox="0 0 24 24"
  >
    <path
      d="M 3.5 5.5 Q 3 3.5 5.5 3.2 Q 11 2.8 18.5 3.5 Q 21 3.8 20.8 6 Q 21 11 20.5 18 Q 20.5 21 18 21.2 Q 12 21.5 5.5 20.8 Q 3 20.5 3.2 18 Q 3 12 3.5 5.5 Z"
      :fill="status === 'completed' ? 'var(--pink)' : status === 'in-progress' ? 'color-mix(in srgb, var(--orange) 16%, var(--paper))' : 'var(--paper)'"
      :stroke="status === 'completed' ? 'var(--pink-deep)' : status === 'in-progress' ? 'var(--orange)' : 'var(--ink-soft)'"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2.2"
    />
    <path
      v-if="status === 'completed'"
      d="M 6 12 Q 8 15 9 16 Q 13 10 16 7"
      fill="none"
      stroke="#fff"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2.8"
    />
    <path
      v-else-if="status === 'in-progress'"
      d="M 6.5 12 Q 10 11.1 17.3 12.1"
      fill="none"
      stroke="var(--red-ink)"
      stroke-linecap="round"
      stroke-width="2.4"
    />
  </svg>
</template>

<style scoped>
.hand-checkbox {
  width: 100%;
  height: 100%;
  transition: all 0.2s;
}
</style>
