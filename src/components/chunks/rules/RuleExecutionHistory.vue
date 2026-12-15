<script>
export default {
  name: 'RuleExecutionHistory',
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    ruleId: {
      type: Number,
      required: true
    },
    refreshToken: {
      type: [Number, String],
      default: 0
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      open: false,
      loading: false,
      executions: []
    }
  },
  watch: {
    modelValue(value) {
      this.open = value
    },
    open(value) {
      this.$emit('update:model-value', value)
      if (value) this.load()
    },
    refreshToken() {
      if (this.open) this.load()
    }
  },
  created() {
    this.open = this.modelValue
    if (this.open) this.load()
  },
  methods: {
    async load() {
      if (!this.ruleId) return
      this.loading = true
      try {
        this.executions = await this.$store.dispatch('getRuleExecutions', {
          id: this.ruleId,
          limit: 100
        }) || []
      } catch (e) {
        console.error(e)
      } finally {
        this.loading = false
      }
    },
    statusColor(status) {
      if (status === 'success') return 'success'
      if (status === 'failed') return 'error'
      return 'info'
    },
    statusLabel(status) {
      if (status === 'success') return this.$t('Success')
      if (status === 'failed') return this.$t('Failed')
      return this.$t('Running')
    },
    formatDate(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
    },
    formatDuration(ms) {
      if (ms === null || ms === undefined) return '—'
      if (ms < 1000) return `${ms} ${this.$t('ms')}`
      return `${(ms / 1000).toFixed(2)} ${this.$t('s')}`
    },
    triggerText(exec) {
      const key = exec.trigger_key || this.$t('Manual test')
      if (exec.entity_id !== null && exec.entity_id !== undefined) {
        return `${key} (${exec.entity_type || 'id'}: ${exec.entity_id})`
      }
      return key
    },
    outcomeIcon(outcome) {
      if (outcome.skipped) return 'mdi-minus-circle-outline'
      return outcome.ok ? 'mdi-check-circle' : 'mdi-alert-circle'
    },
    outcomeColor(outcome) {
      if (outcome.skipped) return 'info'
      return outcome.ok ? 'success' : 'error'
    },
    outcomeText(outcome) {
      if (outcome.skipped) return this.$t('Skipped (dry run)')
      return outcome.message || (outcome.ok ? this.$t('Success') : this.$t('Failed'))
    },
    artifactLabel(artifact) {
      let kind = this.$t('Event')
      if (artifact.kind === 'screenshot') kind = this.$t('Screenshot')
      if (artifact.kind === 'recording') kind = this.$t('Recording')
      return artifact.event_id ? `${kind} #${artifact.event_id}` : kind
    },
    artifactUrl(artifact) {
      return artifact.url || artifact.media_url || null
    }
  }
}
</script>

<template>
  <VDialog
    v-model="open"
    max-width="950"
    width="95%"
    scrollable
  >
    <VCard>
      <template #title>
        {{ $t('Execution history') }}
      </template>
      <template #append>
        <VBtn
          v-tooltip="$t('Refresh')"
          icon="mdi-refresh"
          variant="text"
          density="comfortable"
          :loading="loading"
          @click="load"
        />
        <VBtn
          icon="mdi-close"
          variant="text"
          density="comfortable"
          @click="open = false"
        />
      </template>
      <VDivider/>
      <VCardText style="max-height: 70vh">
        <VSheet
          v-if="loading && executions.length === 0"
          class="text-center pa-6"
        >
          <VProgressCircular indeterminate/>
        </VSheet>
        <VSheet
          v-else-if="executions.length === 0"
          class="text-center pa-6 text-body-2 opacity-70"
        >
          {{ $t('No executions yet') }}
        </VSheet>
        <VExpansionPanels
          v-else
          variant="accordion"
          density="compact"
        >
          <VExpansionPanel
            v-for="exec in executions"
            :key="exec.id"
          >
            <VExpansionPanelTitle>
              <div class="d-flex flex-wrap align-center ga-2 py-1">
                <span class="text-body-2">{{ formatDate(exec.started_at) }}</span>
                <VChip
                  size="x-small"
                  variant="tonal"
                  :color="statusColor(exec.status)"
                >
                  {{ statusLabel(exec.status) }}
                </VChip>
                <VChip
                  v-if="exec.dry_run"
                  size="x-small"
                  variant="tonal"
                  color="info"
                >
                  {{ $t('Test run') }}
                </VChip>
                <span class="text-caption opacity-70">{{ triggerText(exec) }}</span>
                <span class="text-caption opacity-70">
                  {{ formatDuration(exec.duration_ms) }}
                </span>
              </div>
            </VExpansionPanelTitle>
            <VExpansionPanelText>
              <div
                v-if="exec.outcomes && exec.outcomes.length > 0"
                class="mb-2"
              >
                <div class="text-subtitle-2 mb-1">
                  {{ $t('Results') }}
                </div>
                <div
                  v-for="(outcome, index) in exec.outcomes"
                  :key="index"
                  class="d-flex align-center mb-1"
                >
                  <VIcon
                    :icon="outcomeIcon(outcome)"
                    :color="outcomeColor(outcome)"
                    size="small"
                    class="mr-2"
                  />
                  <span class="font-weight-medium mr-2">{{ outcome.action_key || $t('Action') }}</span>
                  <span class="text-body-2">{{ outcomeText(outcome) }}</span>
                </div>
              </div>
              <div
                v-if="exec.error"
                class="text-error text-body-2 mb-2"
              >
                {{ exec.error }}
              </div>
              <div
                v-if="exec.artifacts && exec.artifacts.length > 0"
              >
                <div class="text-subtitle-2 mb-1">
                  {{ $t('Event links') }}
                </div>
                <template
                  v-for="(artifact, index) in exec.artifacts"
                  :key="index"
                >
                  <VBtn
                    v-if="artifactUrl(artifact)"
                    :href="artifactUrl(artifact)"
                    target="_blank"
                    rel="noopener"
                    size="small"
                    variant="tonal"
                    class="mr-2 mb-1"
                    prepend-icon="mdi-open-in-new"
                  >
                    {{ artifactLabel(artifact) }}
                  </VBtn>
                </template>
              </div>
            </VExpansionPanelText>
          </VExpansionPanel>
        </VExpansionPanels>
      </VCardText>
    </VCard>
  </VDialog>
</template>

<style scoped>
</style>
