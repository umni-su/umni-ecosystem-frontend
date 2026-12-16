<script>
export default {
  name: 'DashboardFeedWidget',
  props: {
    data: {
      type: Object,
      default: () => ({})
    }
  },
  computed: {
    items() {
      return this.data?.items || []
    }
  },
  methods: {
    levelColor(level) {
      switch ((level || '').toLowerCase()) {
        case 'error':
          return 'error'
        case 'warning':
        case 'warn':
          return 'warning'
        case 'info':
          return 'info'
        default:
          return 'default'
      }
    },
    levelIcon(level) {
      switch ((level || '').toLowerCase()) {
        case 'error':
          return 'mdi-alert-circle-outline'
        case 'warning':
        case 'warn':
          return 'mdi-alert-outline'
        case 'info':
          return 'mdi-information-outline'
        default:
          return 'mdi-bug-outline'
      }
    },
    formatTime(value) {
      if (!value) {
        return ''
      }
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString()
    }
  }
}
</script>

<template>
  <div class="dash-feed">
    <div v-if="!items.length" class="dash-feed__empty">
      {{ $t('No data') }}
    </div>
    <div
      v-for="(item, index) in items"
      :key="item.id ?? index"
      class="dash-feed__row"
    >
      <VIcon
        :icon="levelIcon(item.level)"
        :color="levelColor(item.level)"
        size="18"
        class="mt-1"
      />
      <div class="dash-feed__content">
        <div class="dash-feed__title" :title="item.title">{{ item.title }}</div>
        <div class="dash-feed__meta">
          <span v-if="item.meta">{{ item.meta }}</span>
          <span v-if="item.time">{{ formatTime(item.time) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dash-feed {
  height: 100%;
  overflow: auto;
  padding: 0 12px 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dash-feed__empty {
  flex-grow: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.5;
  font-size: 13px;
}

.dash-feed__row {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.dash-feed__content {
  min-width: 0;
  flex-grow: 1;
}

.dash-feed__title {
  font-size: 13px;
  line-height: 1.35;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  word-break: break-word;
}

.dash-feed__meta {
  display: flex;
  gap: 8px;
  font-size: 11px;
  opacity: 0.55;
  margin-top: 2px;
}
</style>
