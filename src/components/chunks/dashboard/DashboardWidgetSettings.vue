<script>
export default {
  name: 'DashboardWidgetSettings',
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    descriptor: {
      type: Object,
      default: null
    },
    widget: {
      type: Object,
      default: null
    },
    saving: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'save'],
  data() {
    return {
      title: '',
      options: {},
      sourceItems: {},
      sourceLoading: {},
      error: ''
    }
  },
  computed: {
    fields() {
      return this.descriptor?.options_schema?.fields || {}
    },
    isEdit() {
      return !!(this.widget && this.widget.id)
    },
    dialogTitle() {
      return this.isEdit ? this.$t('Widget settings') : this.$t('Add widget')
    }
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(value) {
        if (value) {
          this.initForm()
        }
      }
    }
  },
  methods: {
    initForm() {
      this.error = ''
      this.sourceItems = {}
      this.sourceLoading = {}
      this.title = this.widget?.title || ''
      const options = {...(this.widget?.options || {})}
      for (const [name, field] of Object.entries(this.fields)) {
        if (options[name] === undefined || options[name] === null) {
          if (field.default !== undefined && field.default !== null) {
            options[name] = field.default
          }
        }
      }
      this.options = options
      this.loadSources()
    },
    async loadSources() {
      const sources = new Set(
        Object.values(this.fields)
          .map(field => field.source)
          .filter(Boolean)
      )
      for (const source of sources) {
        this.sourceLoading = {...this.sourceLoading, [source]: true}
        try {
          let items = []
          if (source === 'storages') {
            let storages = this.$store.getters['getStorages']
            if (!storages || !storages.length) {
              storages = await this.$store.dispatch('getStorages')
            }
            items = (storages || []).map(storage => ({
              value: storage.id,
              title: storage.name,
              subtitle: storage.type
            }))
          } else if (source === 'cameras') {
            let cameras = this.$store.getters['getCameras']
            if (!cameras || !cameras.length) {
              cameras = await this.$store.dispatch('getCameras')
            }
            items = (cameras || []).map(camera => ({
              value: camera.id,
              title: camera.name
            }))
          } else if (source === 'sensors') {
            const res = await this.$store.dispatch('sensors/getSensors', {
              page: 1,
              size: 200,
              term: null
            })
            const list = Array.isArray(res) ? res : (res?.items || [])
            items = list.map(sensor => ({
              value: sensor.id,
              title: sensor.visible_name || sensor.name || `#${sensor.id}`,
              subtitle: sensor.device?.name || ''
            }))
          }
          this.sourceItems = {...this.sourceItems, [source]: items}
        } catch (e) {
          this.sourceItems = {...this.sourceItems, [source]: []}
        } finally {
          this.sourceLoading = {...this.sourceLoading, [source]: false}
        }
      }
    },
    fieldItems(field) {
      if (field.constraints?.options?.length) {
        return field.constraints.options.map(option => ({
          value: option.value,
          title: option.label
        }))
      }
      if (field.source) {
        return this.sourceItems[field.source] || []
      }
      return []
    },
    close() {
      this.$emit('update:modelValue', false)
    },
    submit() {
      if (!Object.keys(this.fields).length) {
        this.error = ''
        this.$emit('save', {
          title: this.title.trim() || null,
          options: {...(this.widget?.options || {})}
        })
        return
      }
      const options = {}
      for (const [name, field] of Object.entries(this.fields)) {
        let value = this.options[name]
        if (value === '') {
          value = null
        }
        if (field.required && (value === undefined || value === null)) {
          this.error = `${field.label}: ${this.$t('Required')}`
          return
        }
        if (value === null) {
          if (field.type !== 'string' && field.default !== null && field.default !== undefined) {
            continue
          }
          options[name] = null
          continue
        }
        if (value !== undefined) {
          options[name] = value
        }
      }
      this.error = ''
      this.$emit('save', {
        title: this.title.trim() || null,
        options
      })
    }
  }
}
</script>

<template>
  <VDialog
    :model-value="modelValue"
    max-width="520"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <VCard>
      <VCardItem :title="dialogTitle" :subtitle="descriptor?.title">
        <template #append>
          <VBtn
            icon="mdi-close"
            variant="text"
            size="small"
            density="comfortable"
            @click="close"
          />
        </template>
      </VCardItem>
      <VCardText class="d-flex flex-column ga-3 pt-2">
        <VAlert
          v-if="error"
          type="error"
          variant="tonal"
          density="compact"
        >
          {{ error }}
        </VAlert>
        <VTextField
          v-model="title"
          :label="$t('Title')"
          :placeholder="descriptor?.title"
          variant="outlined"
          density="compact"
          hide-details
          clearable
        />
        <template
          v-for="(field, name) in fields"
          :key="name"
        >
          <VSelect
            v-if="field.ui_type === 'select'"
            v-model="options[name]"
            :label="field.label"
            :hint="field.description || undefined"
            :items="fieldItems(field)"
            item-title="title"
            item-value="value"
            :loading="!!field.source && !!sourceLoading[field.source]"
            :clearable="!field.required || !!field.clearable"
            variant="outlined"
            density="compact"
            persistent-hint
            :multiple="!!field.multiple"
          />
          <VCheckbox
            v-else-if="field.ui_type === 'checkbox'"
            v-model="options[name]"
            :label="field.label"
            color="primary"
            density="compact"
            hide-details
          />
          <VTextField
            v-else-if="field.ui_type === 'number'"
            v-model.number="options[name]"
            type="number"
            :label="field.label"
            :hint="field.description || undefined"
            :min="field.constraints?.min"
            :max="field.constraints?.max"
            :step="field.type === 'integer' ? 1 : 0.1"
            variant="outlined"
            density="compact"
            persistent-hint
          />
          <VTextField
            v-else
            v-model="options[name]"
            :label="field.label"
            :hint="field.description || undefined"
            variant="outlined"
            density="compact"
            persistent-hint
          />
        </template>
      </VCardText>
      <VCardActions>
        <VSpacer/>
        <VBtn variant="text" :disabled="saving" @click="close">
          {{ $t('Cancel') }}
        </VBtn>
        <VBtn
          variant="tonal"
          color="primary"
          :loading="saving"
          @click="submit"
        >
          {{ $t('Save') }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped>
</style>
