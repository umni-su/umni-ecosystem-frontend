<script>
import {markRaw} from 'vue'
import * as echarts from 'echarts'
import DashboardSensorControl from './DashboardSensorControl.vue'
import formatBytesValue from '../../../js/helpers/formatBytes.js'

const DEFAULT_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#a855f7']

function withAlpha(color, alpha) {
  if (/^#[0-9a-f]{6}$/i.test(color || '')) {
    const r = parseInt(color.slice(1, 3), 16)
    const g = parseInt(color.slice(3, 5), 16)
    const b = parseInt(color.slice(5, 7), 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  return color
}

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
    seriesList() {
      const source = Array.isArray(this.data?.series) && this.data.series.length
        ? this.data.series
        : [{
          name: '',
          points: this.data?.points || [],
          unit: this.data?.unit || '',
          axis: 'left'
        }]
      return source.map((item, index) => ({
        name: item.name || '',
        unit: item.unit || '',
        axis: item.axis === 'right' ? 'right' : 'left',
        color: item.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
        points: (item.points || [])
          .filter(point => point && point.v !== null && point.v !== undefined && !Number.isNaN(Number(point.v)))
          .map(point => [Number(point.t) * 1000, Number(point.v)])
      }))
    },
    hasRightAxis() {
      return this.seriesList.some(series => series.axis === 'right')
    },
    legendItems() {
      if (this.seriesList.length < 2) {
        return []
      }
      return this.seriesList.map(series => {
        const last = series.points.length ? series.points[series.points.length - 1][1] : null
        return {
          name: series.name,
          color: series.color,
          valueText: this.formatValue(last, series.unit)
        }
      })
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
    formatValue(value, unit) {
      if (value === null || value === undefined || Number.isNaN(Number(value))) {
        return '—'
      }
      const number = Number(value)
      if (unit === 'bytes') {
        const formatted = formatBytesValue(number)
        return `${formatted.val} ${formatted.size}`
      }
      if (unit === '%') {
        return `${number.toFixed(1)}%`
      }
      const text = Number.isInteger(number) ? String(number) : number.toFixed(1)
      return unit ? `${text} ${unit}` : text
    },
    formatAxisValue(value, unit) {
      if (unit === 'bytes') {
        return this.formatValue(value, 'bytes')
      }
      if (unit === '%') {
        return `${Math.round(Number(value))}%`
      }
      return String(value)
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
      const primary = this.seriesList[0] || {unit: this.data?.unit || ''}
      const rightSeries = this.seriesList.find(series => series.axis === 'right')
      const yAxis = [{
        type: 'value',
        ...axis,
        axisLine: {show: false},
        axisTick: {show: false},
        splitLine: {lineStyle: {opacity: 0.15}},
        axisLabel: {
          fontSize: 10,
          formatter: (value) => this.formatAxisValue(value, primary.unit)
        }
      }]
      if (this.hasRightAxis) {
        yAxis.push({
          type: 'value',
          position: 'right',
          scale: true,
          axisLine: {show: false},
          axisTick: {show: false},
          splitLine: {show: false},
          axisLabel: {
            fontSize: 10,
            formatter: (value) => this.formatAxisValue(value, rightSeries?.unit || '')
          }
        })
      }
      this.chart.setOption({
        backgroundColor: 'transparent',
        animation: false,
        grid: {left: 4, right: 8, top: 8, bottom: 8, containLabel: true},
        tooltip: {
          trigger: 'axis',
          formatter: (params) => {
            const list = Array.isArray(params) ? params : [params]
            if (!list.length) {
              return ''
            }
            const timestamp = Array.isArray(list[0].value) ? list[0].value[0] : null
            const title = timestamp ? new Date(timestamp).toLocaleTimeString() : ''
            const rows = list.map(item => {
              const series = this.seriesList[item.seriesIndex] || {}
              const value = Array.isArray(item.value) ? item.value[1] : item.value
              const marker = item.marker || ''
              const name = item.seriesName ? `${item.seriesName}: ` : ''
              return `${marker}${name}${this.formatValue(value, series.unit)}`
            })
            return [title, ...rows].filter(Boolean).join('<br/>')
          }
        },
        xAxis: {
          type: 'time',
          boundaryGap: false,
          axisLine: {show: false},
          axisTick: {show: false},
          axisLabel: {show: false},
          splitLine: {show: false}
        },
        yAxis,
        series: this.seriesList.map((series, index) => ({
          name: series.name,
          type: 'line',
          symbol: 'none',
          smooth: 0.2,
          data: series.points,
          yAxisIndex: series.axis === 'right' ? 1 : 0,
          lineStyle: {width: 2, color: series.color},
          itemStyle: {color: series.color},
          ...(index === 0 ? {areaStyle: {color: withAlpha(series.color, 0.12)}} : {})
        }))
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
    <div v-if="legendItems.length > 1" class="dash-series__legend">
      <div
        v-for="item in legendItems"
        :key="item.name"
        class="dash-series__legend-item"
      >
        <span class="dash-series__legend-dot" :style="{backgroundColor: item.color}"/>
        <span class="dash-series__legend-name">{{ item.name }}</span>
        <span class="dash-series__legend-value">{{ item.valueText }}</span>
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
  padding: 0 12px 14px 12px;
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

.dash-series__legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin-top: 2px;
  margin-bottom: 2px;
  font-size: 11px;
}

.dash-series__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  white-space: nowrap;
}

.dash-series__legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.dash-series__legend-name {
  opacity: 0.65;
}

.dash-series__legend-value {
  font-weight: 500;
}

.dash-series__chart {
  flex: 1 1 auto;
  min-height: 50px;
  width: 100%;
}
</style>
