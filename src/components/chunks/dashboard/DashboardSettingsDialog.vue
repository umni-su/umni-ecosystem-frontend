<script>
export default {
  name: 'DashboardSettingsDialog',
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    dashboard: {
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
      name: '',
      slug: '',
      description: '',
      is_default: false,
      active: true,
      error: ''
    }
  },
  computed: {
    isEdit() {
      return !!(this.dashboard && this.dashboard.id)
    },
    dialogTitle() {
      return this.isEdit ? this.$t('Edit dashboard') : this.$t('Add dashboard')
    }
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(value) {
        if (value) {
          this.error = ''
          this.name = this.dashboard?.name || ''
          this.slug = this.dashboard?.slug || ''
          this.description = this.dashboard?.description || ''
          this.is_default = !!this.dashboard?.is_default
          this.active = this.dashboard?.active !== false
        }
      }
    }
  },
  methods: {
    close() {
      this.$emit('update:modelValue', false)
    },
    submit() {
      if (!this.name.trim()) {
        this.error = `${this.$t('Name')}: ${this.$t('Required')}`
        return
      }
      this.error = ''
      this.$emit('save', {
        name: this.name.trim(),
        slug: this.slug.trim() || this.name.trim(),
        description: this.description.trim() || null,
        is_default: this.is_default,
        active: this.active,
        options: this.dashboard?.options || {columns: 12}
      })
    }
  }
}
</script>

<template>
  <VDialog
    :model-value="modelValue"
    max-width="460"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <VCard>
      <VCardItem :title="dialogTitle">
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
        <VAlert v-if="error" type="error" variant="tonal" density="compact">
          {{ error }}
        </VAlert>
        <VTextField
          v-model="name"
          :label="$t('Name')"
          variant="outlined"
          density="compact"
          hide-details
          autofocus
        />
        <VTextField
          v-model="slug"
          :label="$t('Slug')"
          variant="outlined"
          density="compact"
          hide-details
          :placeholder="$t('Auto')"
        />
        <VTextField
          v-model="description"
          :label="$t('Description')"
          variant="outlined"
          density="compact"
          hide-details
          clearable
        />
        <VCheckbox
          v-model="is_default"
          :label="$t('Default dashboard')"
          color="primary"
          density="compact"
          hide-details
        />
        <VCheckbox
          v-model="active"
          :label="$t('Active')"
          color="primary"
          density="compact"
          hide-details
        />
      </VCardText>
      <VCardActions>
        <VSpacer/>
        <VBtn variant="text" :disabled="saving" @click="close">
          {{ $t('Cancel') }}
        </VBtn>
        <VBtn variant="tonal" color="primary" :loading="saving" @click="submit">
          {{ $t('Save') }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
