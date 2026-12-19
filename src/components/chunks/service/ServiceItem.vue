<script>
export default {
  name: 'ServiceItem',
  props: {
    service: {
      type: Object,
      required: true
    }
  },
  computed: {
    healthy() {
      return !!this.service.healthy
    },
    statusColor() {
      return this.healthy ? 'success' : 'error'
    },
    statusIcon() {
      return this.healthy ? 'mdi-check-circle' : 'mdi-close-circle'
    },
    title() {
      return this.service.title || this.service.name
    },
    metrics() {
      return Object.entries(this.service.metrics || {}).filter(
        ([key]) => key !== 'metrics_error'
      )
    },
    metricsError() {
      return this.service.metrics?.metrics_error || null
    },
    relatedRoute() {
      const routes = {
        cameras: 'cameras',
        log: 'logs',
        plugins: 'plugins',
        rule: 'rules',
        storage: 'storages',
        backup: 'backup'
      }
      return routes[this.service.name] || null
    }
  },
  methods: {
    formatUptime(seconds) {
      if (seconds === null || seconds === undefined) return '—'
      const total = Math.max(0, Number(seconds))
      const days = Math.floor(total / 86400)
      const hours = Math.floor((total % 86400) / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const secs = total % 60
      const parts = []
      if (days) parts.push(`${days}d`)
      if (hours) parts.push(`${hours}h`)
      if (minutes) parts.push(`${minutes}m`)
      if (!days && !hours) parts.push(`${secs}s`)
      return parts.join(' ')
    },
    formatDate(value) {
      if (!value) return '—'
      const m = this.$moment(value)
      return m.isValid() ? m.format('DD.MM.YYYY HH:mm:ss') : String(value)
    },
    formatMetric(key, value) {
      if (value === null || value === undefined || value === '') return '—'
      if (typeof value === 'boolean') return this.$t(value ? 'Yes' : 'No')
      if (Array.isArray(value)) {
        if (!value.length) return '—'
        if (key === 'tasks') {
          return value.map(task => this.formatTask(task)).join('\n')
        }
        return value.join(', ')
      }
      if (typeof value === 'object') return JSON.stringify(value)
      if (typeof value === 'string' && key.endsWith('_at')) {
        return this.formatDate(value)
      }
      return value
    },
    formatTask(task) {
      const parts = [task.name || '—']
      if (task.status) parts.push(task.status)
      if (task.next_run) parts.push(`${this.$t('Next run')}: ${this.formatDate(task.next_run)}`)
      if (task.last_run) parts.push(`${this.$t('Last run')}: ${this.formatDate(task.last_run)}`)
      if (task.last_result) parts.push(`${this.$t('Last result')}: ${task.last_result}`)
      return parts.join(' · ')
    }
  }
}
</script>

<template>
  <VCard
    variant="outlined"
    class="service-card"
  >
    <VCardItem>
      <template #prepend>
        <VAvatar
          :color="statusColor"
          variant="tonal"
        >
          <VIcon :icon="statusIcon"/>
        </VAvatar>
      </template>
      <template #title>
        <div class="d-flex align-center flex-wrap ga-2">
          <span>{{ $t(title) }}</span>
          <VChip
            size="small"
            :color="statusColor"
            variant="tonal"
          >
            {{ $t(healthy ? 'Running' : 'Stopped') }}
          </VChip>
          <VChip
            v-if="service.autorun"
            size="small"
            color="primary"
            variant="tonal"
          >
            {{ $t('Autorun') }}
          </VChip>
        </div>
      </template>
      <template #subtitle>
        <span v-if="service.description">{{ $t(service.description) }}</span>
        <span
          v-else
          class="text-medium-emphasis"
        >{{ service.name }}</span>
      </template>
      <template #append>
        <VBtn
          v-if="relatedRoute"
          :to="{name: relatedRoute}"
          icon="mdi-open-in-new"
          variant="text"
          size="small"
          :title="$t('Open')"
        />
      </template>
    </VCardItem>
    <VCardText class="pt-0">
      <div class="d-flex flex-wrap ga-2 mb-3 text-caption text-medium-emphasis">
        <span>{{ $t('Uptime') }}: {{ formatUptime(service.uptime_seconds) }}</span>
        <span v-if="service.started_at">· {{ $t('Started') }}: {{ formatDate(service.started_at) }}</span>
      </div>
      <VAlert
        v-if="!service.healthy && service.status_detail"
        type="warning"
        density="compact"
        variant="tonal"
        class="mb-3"
      >
        {{ $t(service.status_detail) }}
      </VAlert>
      <VAlert
        v-if="metricsError"
        type="error"
        density="compact"
        variant="tonal"
        class="mb-3"
      >
        {{ metricsError }}
      </VAlert>
      <div
        v-if="metrics.length"
        class="metric-list"
      >
        <div
          v-for="[key, value] in metrics"
          :key="key"
          class="metric-row"
        >
          <span class="text-medium-emphasis">{{ $t(key) }}</span>
          <span class="metric-value">{{ formatMetric(key, value) }}</span>
        </div>
      </div>
      <div
        v-else
        class="text-caption text-medium-emphasis"
      >
        {{ $t('No metrics available') }}
      </div>
    </VCardText>
  </VCard>
</template>

<style scoped>
.service-card {
  height: 100%;
}

.metric-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 0.8125rem;
  line-height: 1.4;
}

.metric-value {
  text-align: right;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
</style>
