<script>
export default {
  name: 'BackupComponentsSelect',
  props: {
    modelValue: {
      type: Object,
      default: () => ({})
    },
    components: {
      type: Array,
      default: () => []
    },
    preset: {
      type: String,
      default: 'full'
    }
  },
  emits: ['update:model-value'],
  computed: {
    selection() {
      return this.modelValue || {}
    }
  },
  methods: {
    isChecked(component, key) {
      if (this.preset === 'full') {
        return key === 'data' ? component.has_data : component.has_files
      }
      return !!this.selection[component.id]?.[key]
    },
    toggle(component, key) {
      if (this.preset === 'full') {
        return
      }
      const next = {...this.selection}
      const current = {...(next[component.id] || {data: false, files: false})}
      current[key] = !current[key]
      next[component.id] = current
      this.$emit('update:model-value', next)
    }
  }
}
</script>

<template>
  <div>
    <VAlert
      v-if="preset === 'full'"
      type="info"
      variant="tonal"
      density="compact"
      class="mb-2"
    >
      {{ $t('Full backup includes all components') }}
    </VAlert>
    <VList density="compact" border rounded class="mb-2">
      <VListItem
        v-for="component in components"
        :key="component.id"
        :title="$t(component.name)"
        :subtitle="$t(component.description)"
      >
        <template #append>
          <div class="d-flex align-center ga-4">
            <VCheckbox
              :model-value="isChecked(component, 'data')"
              :disabled="!component.has_data || preset === 'full'"
              hide-details
              density="compact"
              :label="$t('Data')"
              @update:model-value="toggle(component, 'data')"
            />
            <VCheckbox
              :model-value="isChecked(component, 'files')"
              :disabled="!component.has_files || preset === 'full'"
              hide-details
              density="compact"
              :label="$t('Files')"
              @update:model-value="toggle(component, 'files')"
            />
          </div>
        </template>
      </VListItem>
    </VList>
  </div>
</template>

<style scoped>

</style>
