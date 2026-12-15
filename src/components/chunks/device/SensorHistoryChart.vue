<script>
import * as echarts from 'echarts'
import {markRaw} from 'vue'

const CHART_KINDS = ['numeric', 'binary', 'enum']
const ENUM_PALETTE = [
  '#008dd2', '#43a047', '#ef6c00', '#8e24aa',
  '#e53935', '#00acc1', '#f9a825', '#5e35b1',
  '#6d4c41', '#546e7a'
]
const ROLE_COLORS = {
  temperature: '#ef6c00',
  ntc: '#ef6c00',
  humidity: '#039be5',
  pressure: '#8e24aa',
  co2: '#43a047',
  energy: '#f9a825',
  power: '#008dd2',
  power_meter: '#008dd2',
  battery: '#66bb6a',
  illuminance: '#fbc02d',
  voltage: '#26a69a',
  current: '#26a69a',
  brightness: '#f9a825',
  color_temp: '#ffb74d'
}

export default {
  name: 'SensorHistoryChart',
  props: {
    data: {
      type: Object,
      default: null
    },
    loading: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      chart: null,
      resizeObserver: null,
      pointMap: {},
      mainSeriesName: '',
      hoveredSegment: null
    }
  },
  computed: {
    appTheme() {
      return this.$store.getters['getTheme']
    },
    kind() {
      return this.data?.sensor?.kind ?? 'unsupported'
    },
    points() {
      return this.data?.points ?? []
    },
    hasPoints() {
      return this.points.length > 0
    },
    isChartKind() {
      return CHART_KINDS.includes(this.kind)
    },
    seriesColor() {
      if (!this.data) return '#008dd2'
      if (this.kind === 'numeric') {
        return ROLE_COLORS[this.data.sensor?.role] ?? '#008dd2'
      }
      return '#008dd2'
    },
    dateTimeFormat() {
      return this.$store.getters['getDateTimeFormat'] || 'DD.MM.YYYY HH:mm'
    },
    axisTimeFormat() {
      if (!this.data?.range) return 'HH:mm'
      const span = this.$moment(this.data.range.end).valueOf() -
          this.$moment(this.data.range.start).valueOf()
      if (span <= 2 * 24 * 3600 * 1000) return 'HH:mm'
      if (span <= 60 * 24 * 3600 * 1000) return 'DD.MM HH:mm'
      return 'DD.MM'
    },
    colorSegments() {
      const data = this.data
      if (!data || !Array.isArray(data.points) || data.points.length === 0) return []
      const start = this.$moment(data.range.start).valueOf()
      const end = this.$moment(data.range.end).valueOf()
      const points = data.points
          .map(p => ({t: Number(p.t), v: p.v}))
          .sort((a, b) => a.t - b.t)
      const segments = []

      if (points[0].t > start) {
        segments.push({
          key: 'gap',
          color: 'transparent',
          grow: Math.max(points[0].t - start, 1),
          title: '—',
          value: '—',
          time: null,
          checker: true
        })
      }

      for (let i = 0; i < points.length; i++) {
        const segStart = Math.max(points[i].t, start)
        const segEnd = i + 1 < points.length ? Math.min(points[i + 1].t, end) : end
        if (segEnd <= segStart) continue
        segments.push({
          key: i,
          color: this.normalizeColor(points[i].v),
          grow: segEnd - segStart,
          title: `${this.$moment(segStart).format(this.dateTimeFormat)} — ${points[i].v}`,
          value: points[i].v,
          time: this.$moment(segStart).format(this.dateTimeFormat),
          checker: false
        })
      }
      return segments
    }
  },
  mounted() {
    this.applyData()
  },
  beforeUnmount() {
    this.disposeChart()
  },
  watch: {
    data: {
      deep: true,
      handler() {
        this.applyData()
      }
    },
    loading(value) {
      if (value) {
        this.disposeChart()
      } else {
        this.applyData()
      }
    },
    appTheme() {
      this.applyData()
    }
  },
  methods: {
    escapeHtml(value) {
      return String(value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
    },
    formatNumber(value) {
      const num = Number(value)
      if (!Number.isFinite(num)) return value ?? ''
      if (Math.abs(num) >= 100) {
        return num.toLocaleString(undefined, {maximumFractionDigits: 1})
      }
      return num.toLocaleString(undefined, {maximumFractionDigits: 2})
    },
    normalizeColor(raw) {
      if (raw === null || raw === undefined) return '#9e9e9e'
      const text = String(raw).trim()
      if (/^#?[0-9a-f]{6}([0-9a-f]{2})?$/i.test(text)) {
        return text.startsWith('#') ? text : `#${text}`
      }
      if (/^\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}$/.test(text)) {
        return `rgb(${text.replace(/\s+/g, '')})`
      }
      try {
        const obj = typeof raw === 'object' ? raw : JSON.parse(text)
        if (obj && typeof obj === 'object') {
          if (typeof obj.hex === 'string') return this.normalizeColor(obj.hex)
          if (obj.r !== undefined && obj.g !== undefined && obj.b !== undefined) {
            return `rgb(${obj.r}, ${obj.g}, ${obj.b})`
          }
          if (obj.red !== undefined && obj.green !== undefined && obj.blue !== undefined) {
            return `rgb(${obj.red}, ${obj.green}, ${obj.blue})`
          }
        }
      } catch (e) {
        // не JSON — ниже вернём заглушку
      }
      return '#9e9e9e'
    },
    applyData() {
      if (this.loading) {
        this.disposeChart()
        return
      }
      const map = {}
      if (this.data?.points) {
        for (const point of this.data.points) {
          map[String(point.t)] = point
        }
      }
      this.pointMap = map
      this.hoveredSegment = null

      const shouldRender = this.isChartKind && this.hasPoints
      if (!shouldRender) {
        this.disposeChart()
        return
      }
      this.$nextTick(() => {
        if (!this.isChartKind || !this.hasPoints) {
          this.disposeChart()
          return
        }
        this.ensureChart()
        if (this.chart) {
          this.chart.setOption(this.buildOption(), true)
        }
      })
    },
    ensureChart() {
      const el = this.$refs.chart
      if (!el) return
      if (!this.chart) {
        this.chart = markRaw(echarts.init(el))
        if (typeof ResizeObserver !== 'undefined') {
          this.resizeObserver = new ResizeObserver(() => {
            this.chart?.resize()
          })
          this.resizeObserver.observe(el)
        }
      }
    },
    disposeChart() {
      if (this.resizeObserver) {
        this.resizeObserver.disconnect()
        this.resizeObserver = null
      }
      if (this.chart) {
        this.chart.dispose()
        this.chart = null
      }
    },
    resize() {
      this.chart?.resize()
    },
    themeColors() {
      const dark = this.appTheme === 'dark'
      return {
        text: dark ? '#b0bec5' : '#546e7a',
        muted: dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.45)',
        grid: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
        tooltipBg: dark ? '#263238' : '#ffffff',
        tooltipBorder: dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)',
        tooltipText: dark ? '#eceff1' : '#263238',
        zoomBg: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)'
      }
    },
    hexToRgba(hex, alpha) {
      let value = String(hex).replace('#', '')
      if (value.length === 3) {
        value = value.split('').map(c => c + c).join('')
      }
      if (!/^[0-9a-f]{6}$/i.test(value)) return `rgba(0,141,210,${alpha})`
      const r = parseInt(value.slice(0, 2), 16)
      const g = parseInt(value.slice(2, 4), 16)
      const b = parseInt(value.slice(4, 6), 16)
      return `rgba(${r},${g},${b},${alpha})`
    },
    tooltipFormatter(params) {
      if (!Array.isArray(params) || params.length === 0) return ''
      const main = params.find(p => p.seriesName === this.mainSeriesName) ?? params[0]
      const t = Array.isArray(main.value) ? main.value[0] : main.value
      const point = this.pointMap[String(t)]
      const time = this.$moment(t).format(this.dateTimeFormat)
      const color = this.seriesColor
      const dot = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${color};margin-right:6px"></span>`
      let html = `<div style="font-weight:600;margin-bottom:4px">${time}</div>`

      if (this.kind === 'binary') {
        const on = Number(point?.v) === 1
        html += `<div>${dot}${this.escapeHtml(on ? this.$t('On') : this.$t('Off'))}</div>`
      } else if (this.kind === 'enum') {
        html += `<div>${dot}${this.escapeHtml(String(point?.v ?? ''))}</div>`
      } else {
        const unit = this.data?.sensor?.unit ? ` ${this.escapeHtml(this.data.sensor.unit)}` : ''
        const value = this.formatNumber(point?.v ?? (Array.isArray(main.value) ? main.value[1] : ''))
        html += `<div>${dot}<strong>${value}${unit}</strong></div>`
        if (this.data?.aggregated && point?.min !== null && point?.min !== undefined &&
            point?.max !== null && point?.max !== undefined) {
          html += `<div style="opacity:.75;font-size:12px;margin-top:2px">` +
              `${this.$t('Minimum')}: ${this.formatNumber(point.min)}${unit} · ` +
              `${this.$t('Maximum')}: ${this.formatNumber(point.max)}${unit}</div>`
        }
      }
      return html
    },
    axisLabelFormatter(value) {
      return this.$moment(value).format(this.axisTimeFormat)
    },
    buildOption() {
      const colors = this.themeColors()
      const sensor = this.data.sensor
      const color = this.seriesColor
      const unit = sensor.unit ? ` ${sensor.unit}` : ''
      const points = this.points
      this.mainSeriesName = sensor.name || 'value'

      const series = []
      let yAxis = {
        type: 'value',
        scale: true,
        axisLine: {show: false},
        axisTick: {show: false},
        axisLabel: {color: colors.muted, formatter: (value) => this.formatNumber(value)},
        splitLine: {lineStyle: {color: colors.grid, type: 'dashed'}}
      }

      if (this.kind === 'numeric') {
        if (this.data.aggregated && points.some(p => p.min !== null && p.min !== undefined &&
            p.max !== null && p.max !== undefined)) {
          // Огибающая min–max под линией средних.
          series.push({
            name: '__min',
            type: 'line',
            data: points.map(p => [p.t, p.min]),
            stack: 'band',
            symbol: 'none',
            silent: true,
            z: 1,
            lineStyle: {width: 0, opacity: 0},
            itemStyle: {opacity: 0},
            areaStyle: {opacity: 0},
            tooltip: {show: false}
          })
          series.push({
            name: '__band',
            type: 'line',
            data: points.map(p => [p.t, Math.max(Number(p.max) - Number(p.min), 0)]),
            stack: 'band',
            symbol: 'none',
            silent: true,
            z: 1,
            lineStyle: {width: 0, opacity: 0},
            itemStyle: {opacity: 0},
            areaStyle: {color, opacity: 0.18},
            tooltip: {show: false}
          })
        }

        const mainSeries = {
          name: this.mainSeriesName,
          type: 'line',
          data: points.map(p => [p.t, p.v]),
          smooth: 0.2,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {color, width: 2},
          itemStyle: {color},
          z: 3
        }
        if (!this.data.aggregated) {
          mainSeries.areaStyle = {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {offset: 0, color: this.hexToRgba(color, 0.22)},
                {offset: 1, color: this.hexToRgba(color, 0.01)}
              ]
            }
          }
        }
        const stats = this.data.stats
        if (stats?.avg !== null && stats?.avg !== undefined && points.length > 1) {
          mainSeries.markLine = {
            silent: true,
            symbol: 'none',
            lineStyle: {type: 'dashed', color, opacity: 0.45},
            label: {
              show: true,
              position: 'insideEndTop',
              color: colors.muted,
              fontSize: 11,
              formatter: () => `${this.$t('Average')} ${this.formatNumber(stats.avg)}${unit}`
            },
            data: [{yAxis: stats.avg}]
          }
        }
        series.push(mainSeries)
      } else if (this.kind === 'binary') {
        yAxis = {
          type: 'value',
          min: 0,
          max: 1,
          interval: 1,
          axisLine: {show: false},
          axisTick: {show: false},
          axisLabel: {
            color: colors.muted,
            formatter: (value) => Number(value) === 1 ? this.$t('On') : this.$t('Off')
          },
          splitLine: {lineStyle: {color: colors.grid, type: 'dashed'}}
        }
        series.push({
          name: this.mainSeriesName,
          type: 'line',
          step: 'end',
          data: points.map(p => [p.t, p.v]),
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {color, width: 2},
          itemStyle: {color},
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {offset: 0, color: this.hexToRgba(color, 0.25)},
                {offset: 1, color: this.hexToRgba(color, 0.02)}
              ]
            }
          }
        })
      } else if (this.kind === 'enum') {
        const categories = this.data.sensor.categories ?? []
        const indexOf = (value) => {
          const idx = categories.indexOf(String(value))
          return idx >= 0 ? idx : 0
        }
        yAxis = {
          type: 'category',
          data: categories,
          axisLine: {lineStyle: {color: colors.grid}},
          axisTick: {show: false},
          axisLabel: {color: colors.text},
          splitLine: {lineStyle: {color: colors.grid, type: 'dashed'}}
        }
        series.push({
          name: this.mainSeriesName,
          type: 'line',
          step: 'end',
          data: points.map(p => ({
            value: [p.t, indexOf(p.v)],
            itemStyle: {color: ENUM_PALETTE[indexOf(p.v) % ENUM_PALETTE.length]}
          })),
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: true,
          lineStyle: {color, width: 2},
          itemStyle: {color}
        })
      }

      return {
        backgroundColor: 'transparent',
        animationDuration: 300,
        grid: {
          left: 12,
          right: 20,
          top: 24,
          bottom: 64,
          containLabel: true
        },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: {
            type: 'cross',
            lineStyle: {color: colors.muted, type: 'dashed'},
            label: {
              backgroundColor: colors.tooltipBg,
              color: colors.tooltipText,
              borderColor: colors.tooltipBorder,
              borderWidth: 1,
              formatter: (params) => {
                if (params.axisDimension === 'x') {
                  return this.$moment(params.value).format(this.dateTimeFormat)
                }
                return this.formatNumber(params.value)
              }
            }
          },
          backgroundColor: colors.tooltipBg,
          borderColor: colors.tooltipBorder,
          borderWidth: 1,
          textStyle: {color: colors.tooltipText},
          formatter: (params) => this.tooltipFormatter(params)
        },
        xAxis: {
          type: 'time',
          axisLine: {lineStyle: {color: colors.grid}},
          axisTick: {show: false},
          axisLabel: {
            color: colors.muted,
            hideOverlap: true,
            formatter: (value) => this.axisLabelFormatter(value)
          },
          splitLine: {show: true, lineStyle: {color: colors.grid, type: 'dashed'}}
        },
        yAxis,
        dataZoom: [
          {type: 'inside', throttle: 50},
          {
            type: 'slider',
            height: 18,
            bottom: 8,
            borderColor: 'transparent',
            backgroundColor: colors.zoomBg,
            fillerColor: this.hexToRgba(this.kind === 'numeric' ? color : '#008dd2', 0.18),
            handleStyle: {color: this.kind === 'numeric' ? color : '#008dd2'},
            textStyle: {color: colors.muted},
            showDetail: false
          }
        ],
        series
      }
    }
  }
}
</script>

<template>
  <div class="sensor-history-chart">
    <div
      v-if="loading"
      class="chart-state"
    >
      <VSkeletonLoader
        type="image"
        height="320"
      />
    </div>

    <template v-else-if="data">
      <div
        v-if="kind === 'unsupported'"
        class="chart-state empty-state"
      >
        <VIcon
          icon="mdi-chart-line-variant"
          size="44"
          color="medium-emphasis"
        />
        <div class="text-body-2 text-medium-emphasis mt-2">
          {{ $t('No data for period') }}
        </div>
      </div>

      <div
        v-else-if="!hasPoints"
        class="chart-state empty-state"
      >
        <VIcon
          icon="mdi-chart-timeline-variant-shimmer"
          size="44"
          color="medium-emphasis"
        />
        <div class="text-body-2 text-medium-emphasis mt-2">
          {{ $t('No data for period') }}
        </div>
      </div>

      <div
        v-else-if="kind === 'color'"
        class="color-history"
      >
        <div class="color-info">
          <template v-if="hoveredSegment">
            <span
              class="color-dot"
              :style="{background: hoveredSegment.color}"
            />
            <span class="text-caption">{{ hoveredSegment.time || '—' }}</span>
            <span class="text-caption text-medium-emphasis">{{ hoveredSegment.value }}</span>
          </template>
        </div>
        <div class="color-strip">
          <div
            v-for="segment in colorSegments"
            :key="segment.key"
            class="color-segment"
            :class="{checker: segment.checker}"
            :style="{backgroundColor: segment.color, flexGrow: segment.grow}"
            :title="segment.title"
            @mouseenter="hoveredSegment = segment"
            @mouseleave="hoveredSegment = null"
          />
        </div>
        <div class="color-range text-caption text-medium-emphasis">
          <span>{{ $moment(data.range.start).format(dateTimeFormat) }}</span>
          <span>{{ $moment(data.range.end).format(dateTimeFormat) }}</span>
        </div>
      </div>

      <div
        v-show="isChartKind"
        ref="chart"
        class="chart-canvas"
      />
    </template>
  </div>
</template>

<style scoped>
.sensor-history-chart {
  width: 100%;
  height: 100%;
  min-height: 320px;
}

.chart-canvas {
  width: 100%;
  height: 100%;
  min-height: 320px;
}

.chart-state {
  height: 100%;
  min-height: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.color-history {
  height: 100%;
  min-height: 320px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}

.color-info {
  min-height: 22px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.15);
  flex: 0 0 auto;
}

.color-strip {
  display: flex;
  width: 100%;
  height: 56px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.12);
}

.color-segment {
  flex-basis: 0;
  min-width: 2px;
  height: 100%;
  cursor: default;
  transition: filter 0.15s ease;
}

.color-segment:hover {
  filter: brightness(1.15);
}

.color-segment.checker {
  background-image: linear-gradient(45deg, rgba(0, 0, 0, 0.08) 25%, transparent 25%,
      transparent 50%, rgba(0, 0, 0, 0.08) 50%, rgba(0, 0, 0, 0.08) 75%,
      transparent 75%, transparent);
  background-size: 12px 12px;
}

.color-range {
  display: flex;
  justify-content: space-between;
}
</style>
