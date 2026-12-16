<script>
import {markRaw} from 'vue'
import * as echarts from 'echarts'
import DashboardSensorControl from './DashboardSensorControl.vue'

export default {
  name: 'DashboardSeriesWidget',
  components: {DashboardSensorControl},
  props: {
    data: {
      type: Object,
      default: () => ({})
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      chart: null,
      resizeObserver: null
    }
  },
  computed: {
    appTheme() {
      return this.$store.getters['getTheme']
    },
    points() {
      return (this.data?.points || [])
        .filter(point => point && point.v !== null && point.v !== undefined && !Number.isNaN(Number(point.v)))
        .map(point => [Number(point.t) * 1000, Number(point.v)])
    },
    displayValue() {
      const value = this.data?.value
      if (value === null || value === undefined || value === '') {
        return '—'
      }
      const number = Number(value)
      if (Number.isNaN(number)) {
        return String(value)
      }
      return Number.isInteger(number) ? String(number) : number.toFixed(1)
    },
    statsText() {
      const stats = this.data?.stats
      if (!stats || stats.min === null || stats.min === undefined) {
        return ''
      }
      const fmt = (value) => value === null || value === undefined ? '—' : Number(Number(value).toFixed(2))
      return `min ${fmt(stats.min)} · avg ${fmt(stats.avg)} · max ${fmt(stats.max)}`
    }
  },
  mounted() {
    this.initChart()
    this.startResize()
  },
  unmounted() {
    this.stopResize()
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  watch: {
    data: {
      deep: true,
      handler() {
        this.updateChart()
      }
    },
    appTheme() {
      this.reinitChart()
    }
  },
  methods: {
    startResize() {
      if (typeof ResizeObserver !== 'undefined' && this.$refs.chart) {
        this.resizeObserver = new ResizeObserver(() => this.chart?.resize())
        this.resizeObserver.observe(this.$refs.chart)
      } else {
        window.addEventListener('resize', this.resizeChart)
      }
    },
    stopResize() {
      if (this.resizeObserver) {
        this.resizeObserver.disconnect()
        this.resizeObserver = null
      }
      window.removeEventListener('resize', this.resizeChart)
    },
    resizeChart() {
      this.chart?.resize()
    },
    reinitChart() {
      if (this.chart) {
        this.chart.dispose()
        this.chart = null
      }
      this.initChart()
    },
    initChart() {
      if (!this.$refs.chart) {
        return
      }
      this.chart = markRaw(echarts.init(
        this.$refs.chart,
        this.appTheme === 'dark' ? 'dark' : undefined
      ))
      this.updateChart()
    },
    updateChart() {
      if (!this.chart) {
        return
      }
      const axis = {}
      if (this.data?.axis_min !== undefined && this.data?.axis_min !== null) {
        axis.min = this.data.axis_min
      }
      if (this.data?.axis_max !== undefined && this.data?.axis_max !== null) {
        axis.max = this.data.axis_max
      }
      if (Object.keys(axis).length === 0) {
        axis.scale = true
      }
      this.chart.setOption({
        backgroundColor: 'transparent',
        animation: false,
        grid: {left: 4, right: 8, top: 8, bottom: 2, containLabel: true},
        tooltip: {
          trigger: 'axis',
          valueFormatter: (value) => `${value}${this.data?.unit || ''}`
        },
        xAxis: {
          type: 'time',
          boundaryGap: false,
          axisLine: {show: false},
          axisTick: {show: false},
          axisLabel: {show: false},
          splitLine: {show: false}
        },
        yAxis: {
          type: 'value',
          ...axis,
          axisLine: {show: false},
          axisTick: {show: false},
          splitLine: {lineStyle: {opacity: 0.15}},
          axisLabel: {fontSize: 10}
        },
        series: [{
          type: 'line',
          symbol: 'none',
          smooth: 0.2,
          data: this.points,
          lineStyle: {width: 2, color: '#3b82f6'},
          areaStyle: {color: 'rgba(59,130,246,0.12)'}
        }]
      }, true)
    }
  }
}
</script>

<template>
  <div class="dash-series">
    <div class="dash-series__head">
      <div class="dash-series__value">
        {{ displayValue }}<span v-if="data?.unit" class="dash-series__unit">{{ data.unit }}</span>
      </div>
      <div class="dash-series__side">
        <DashboardSensorControl
          v-if="data?.sensor?.writable"
          :sensor="data.sensor"
          :disabled="disabled"
        />
        <div v-if="statsText" class="dash-series__stats">{{ statsText }}</div>
      </div>
    </div>
    <div ref="chart" class="dash-series__chart"/>
  </div>
</template>

<style scoped>
.dash-series {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 12px 10px 12px;
}

.dash-series__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
}

.dash-series__value {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.1;
}

.dash-series__unit {
  font-size: 13px;
  opacity: 0.6;
  margin-left: 2px;
}

.dash-series__side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  min-width: 0;
}

.dash-series__stats {
  font-size: 11px;
  opacity: 0.55;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dash-series__chart {
  flex: 1 1 auto;
  min-height: 50px;
  width: 100%;
}
</style>
