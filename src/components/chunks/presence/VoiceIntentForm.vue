<script>
import {STEP_SCOPES, STEP_TYPES, newStep, sensorItems, stepLabel, stepType} from '../../../js/helpers/voiceIntentSteps.js'
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

const DEFAULT_PRIORITY = 50

export default {
  name: 'VoiceIntentForm',
  props: {
    modelValue: {type: Boolean, default: false},
    intent: {type: Object, default: null}
  },
  emits: ['update:modelValue'],
  data() {
    return {
      saving: false,
      error: '',
      form: {title: '', code: '', priority: DEFAULT_PRIORITY, enabled: true},
      phrases: [],
      steps: []
    }
  },
  computed: {
    isEdit() {
      return !!this.intent
    },
    typeItems() {
      return STEP_TYPES.map(item => ({value: item.value, title: this.$t(item.title)}))
    },
    scopeItems() {
      return STEP_SCOPES.map(item => ({value: item.value, title: this.$t(item.title)}))
    },
    sensors() {
      return sensorItems(this.$store.getters['devices/getDevices'] || [])
    },
    actionsText() {
      return this.steps.map(step => this.stepText(step)).join(', ')
    },
    previewText() {
      if (!this.steps.length) return this.$t('Add at least one action')
      return this.$t('Preview sentence', {
        phrase: this.phrases[0] || this.$t('Your phrase'),
        actions: this.actionsText
      })
    },
    canSave() {
      if (!this.form.title.trim() || !this.steps.length) return false
      return this.isEdit || (this.form.code.trim() && this.phrases.length)
    }
  },
  watch: {
    modelValue(open) {
      if (open) this.reset()
    }
  },
  methods: {
    reset() {
      this.error = ''
      this.phrases = []
      if (this.intent) {
        const {title, code, priority, enabled, steps} = this.intent
        this.form = {title, code, priority, enabled}
        this.steps = steps.map(step => ({...step}))
      } else {
        this.form = {title: '', code: '', priority: DEFAULT_PRIORITY, enabled: true}
        this.steps = [newStep()]
      }
    },
    close() {
      this.$emit('update:modelValue', false)
    },
    stepText(step) {
      const sensor = this.sensors.find(item => item.value === step.sensor_id)
      return stepLabel(step, key => this.$t(key), sensor?.title)
    },
    valueItems(step) {
      return stepType(step.type).values.map(item => ({value: item.value, title: this.$t(item.title)}))
    },
    addStep() {
      this.steps.push(newStep())
    },
    removeStep(index) {
      this.steps.splice(index, 1)
    },
    changeType(step, type) {
      Object.assign(step, {...newStep(type), scope: step.scope})
    },
    async save() {
      if (!this.canSave || this.saving) return
      this.saving = true
      this.error = ''
      const payload = {
        title: this.form.title.trim(),
        priority: this.form.priority,
        enabled: this.form.enabled,
        steps: this.steps
      }
      try {
        if (this.isEdit) {
          await this.$store.dispatch('presence/updateVoiceIntentConfig', {
            intentId: this.intent.id,
            payload
          })
          this.$store.commit('addNotification', createSuccessNotification(this.$t('Voice command saved')))
        } else {
          await this.$store.dispatch('presence/createVoiceIntent', {
            ...payload,
            code: this.form.code.trim(),
            phrases: this.phrases
          })
          this.$store.commit('addNotification', createSuccessNotification(this.$t('Voice command created')))
        }
        this.close()
      } catch (e) {
        const detail = e?.response?.data?.detail
        this.error = typeof detail === 'string' ? detail : this.$t('Failed to save voice command')
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<template>
  <VDialog
    :model-value="modelValue"
    persistent
    max-width="640"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <VCard :title="isEdit ? $t('Edit voice command') : $t('New voice command')">
      <VCardText>
        <VTextField
          v-model="form.title"
          :label="$t('Command name')"
          prepend-inner-icon="mdi-format-title"
          autofocus
        />
        <VTextField
          v-if="!isEdit"
          v-model="form.code"
          class="mt-2"
          :label="$t('Command key')"
          :hint="$t('Command key hint')"
          persistent-hint
          prepend-inner-icon="mdi-key-variant"
        />
        <VCombobox
          v-if="!isEdit"
          v-model="phrases"
          class="mt-2"
          multiple
          chips
          closable-chips
          clearable
          :label="$t('Command phrases')"
          :hint="$t('Phrases hint')"
          persistent-hint
          prepend-inner-icon="mdi-message-text-outline"
        />

        <div class="text-subtitle-2 mt-4 mb-2">
          {{ $t('Actions') }}
        </div>
        <div
          v-for="(step, index) in steps"
          :key="index"
          class="d-flex flex-wrap align-center ga-2 mb-2"
        >
          <VSelect
            :model-value="step.type"
            class="flex-grow-1"
            density="compact"
            hide-details
            :items="typeItems"
            item-value="value"
            item-title="title"
            :label="$t('Action type')"
            @update:model-value="changeType(step, $event)"
          />
          <VSelect
            v-model="step.value"
            class="flex-grow-1"
            density="compact"
            hide-details
            :items="valueItems(step)"
            item-value="value"
            item-title="title"
            :label="$t('Action value')"
          />
          <VSelect
            v-if="step.type === 'device.set'"
            v-model="step.sensor_id"
            class="flex-grow-1"
            density="compact"
            hide-details
            clearable
            :items="sensors"
            item-value="value"
            item-title="title"
            :label="$t('Target sensor')"
            :no-data-text="$t('Nothing found')"
          />
          <VSelect
            v-model="step.scope"
            class="flex-grow-1"
            density="compact"
            hide-details
            :disabled="step.sensor_id != null"
            :items="scopeItems"
            item-value="value"
            item-title="title"
            :label="$t('Action scope')"
          />
          <VBtn
            icon="mdi-close"
            variant="text"
            size="small"
            color="error"
            :title="$t('Remove action')"
            @click="removeStep(index)"
          />
        </div>
        <VBtn
          variant="tonal"
          size="small"
          prepend-icon="mdi-plus"
          :text="$t('Add action')"
          @click="addStep"
        />

        <VAlert
          class="mt-4"
          variant="tonal"
          density="compact"
          color="info"
          icon="mdi-lightbulb-outline"
          :text="previewText"
        />
        <VAlert
          v-if="error"
          class="mt-3"
          variant="tonal"
          density="compact"
          color="error"
          :text="error"
        />
      </VCardText>
      <VCardActions>
        <VSpacer/>
        <VBtn
          variant="text"
          :text="$t('Cancel')"
          @click="close"
        />
        <VBtn
          color="primary"
          variant="tonal"
          :loading="saving"
          :disabled="!canSave"
          :text="$t('Save')"
          @click="save"
        />
      </VCardActions>
    </VCard>
  </VDialog>
</template>
