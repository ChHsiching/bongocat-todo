<script setup lang="ts">
import { Switch } from 'antdv-next'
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
      <Switch
        :aria-label="t('plugins.todo.labels.autoCompleteTitle')"
        :checked="todoStore.autoCompleteParents"
        @change="handleAutoCompleteChange"
      />
    </ProListItem>
  </ProList>
</template>
