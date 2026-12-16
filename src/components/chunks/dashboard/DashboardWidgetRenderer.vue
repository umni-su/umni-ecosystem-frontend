<script>
import DashboardSeriesWidget from './DashboardSeriesWidget.vue'
import DashboardTableWidget from './DashboardTableWidget.vue'
import DashboardFeedWidget from './DashboardFeedWidget.vue'
import DashboardImageWidget from './DashboardImageWidget.vue'

export default {
  name: 'DashboardWidgetRenderer',
  components: {
    DashboardSeriesWidget,
    DashboardTableWidget,
    DashboardFeedWidget,
    DashboardImageWidget
  },
  props: {
    payload: {
      type: Object,
      default: null
    },
    descriptor: {
      type: Object,
      default: null
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    render() {
      return this.payload?.render || this.descriptor?.render || null
    },
    state() {
      return this.payload?.state || null
    },
    isFailed() {
      return this.state === 'error' || this.state === 'unavailable'
    },
    gaugeValue() {
      return Number(this.payload?.data?.value || 0)
    },
    gaugeMax() {
      return Number(this.payload?.data?.max || 100) || 100
    }
  }
}
</script>

<template>
  <div class="dash-renderer">
    <div v-if="!payload" class="dash-renderer__center">
      <VProgressCircular indeterminate size="24" width="2"/>
    </div>
    <div v-else-if="isFailed" class="dash-renderer__error">
      <VIcon
        :icon="state === 'unavailable' ? 'mdi-block-helper' : 'mdi-alert-circle-outline'"
        color="warning"
        size="28"
      />
      <div class="text-body-2">
        {{ $t(state === 'unavailable' ? 'Unavailable' : 'Error') }}
      </div>
      <div v-if="payload.error" class="text-caption opacity-60 text-center">
        {{ payload.error }}
      </div>
    </div>
    <DashboardSeriesWidget
      v-else-if="render === 'series'"
      :data="payload.data"
      :disabled="disabled"
    />
    <DashboardTableWidget
      v-else-if="render === 'table'"
      :data="payload.data"
    />
    <DashboardFeedWidget
      v-else-if="render === 'feed'"
      :data="payload.data"
    />
    <DashboardImageWidget
      v-else-if="render === 'image'"
      :data="payload.data"
    />
    <div v-else-if="render === 'stat'" class="dash-renderer__stat">
      <div class="dash-renderer__stat-value">
        {{ payload.data?.value ?? '—' }}<span v-if="payload.data?.unit">{{ payload.data.unit }}</span>
      </div>
      <div v-if="payload.data?.subtitle" class="text-caption opacity-60">
        {{ payload.data.subtitle }}
      </div>
    </div>
    <div v-else-if="render === 'gauge'" class="dash-renderer__gauge">
      <VProgressCircular
        :model-value="gaugeValue"
        :max="gaugeMax"
        size="90"
        width="8"
        color="primary"
      >
        <span class="text-body-2">{{ Math.round(gaugeValue) }}%</span>
      </VProgressCircular>
      <div v-if="payload.data?.subtitle" class="text-caption opacity-60 mt-2">
        {{ payload.data.subtitle }}
      </div>
    </div>
    <div v-else class="dash-renderer__center text-caption opacity-60">
      {{ $t('No data') }}
    </div>
  </div>
</template>

<style scoped>
.dash-renderer {
  height: 100%;
  width: 100%;
}

.dash-renderer__center,
.dash-renderer__error {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px;
  text-align: center;
}

.dash-renderer__stat,
.dash-renderer__gauge {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px;
}

.dash-renderer__stat-value {
  font-size: 32px;
  font-weight: 600;
  line-height: 1.1;
}

.dash-renderer__stat-value span {
  font-size: 15px;
  opacity: 0.6;
  margin-left: 2px;
}
</style>
