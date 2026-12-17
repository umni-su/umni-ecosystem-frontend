<template>
  <VSheet
    class="camera-metrics pa-3"
    color="transparent"
  >
    <div class="d-flex align-center justify-space-between mb-2">
      <div class="text-subtitle-2">
        <VIcon
          icon="mdi-chart-timeline-variant"
          size="18"
          class="mr-1"
        />
        {{ $t('Camera load') }}
      </div>
      <div class="d-flex ga-1">
        <VBtn
          v-for="option in rangeOptions"
          :key="option"
          size="x-small"
          variant="tonal"
          :color="minutes === option ? 'primary' : 'default'"
          @click="$emit('update:minutes', option)"
        >
          {{ option }} {{ $t('min') }}
        </VBtn>
      </div>
    </div>
    <div
      ref="chartEl"
      class="metrics-chart"
      :style="{height: height + 'px'}"
    />
    <div
      v-if="!loading && (!points || points.length === 0)"
      class="text-caption text-medium-emphasis text-center py-2"
    >
      {{ $t('Collecting metrics...') }}
    </div>
  </VSheet>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'CameraMetricsChart',
  props: {
    points: {
      type: Array,
      default: () => []
    },
    minutes: {
      type: Number,
      default: 10
    },
    loading: {
      type: Boolean,
      default: false
    },
    height: {
      type: Number,
      default: 230
    }
  },
  emits: ['update:minutes'],
  data() {
    return {
      chart: null,
      resizeObserver: null,
      // Выбранные/скрытые пользователем серии легенды (сохраняем между
      // обновлениями данных и setOption с notMerge).
      legendSelected: null,
      rangeOptions: [5, 10, 30, 60]
    }
  },
  computed: {
    appTheme() {
      return this.$store.getters['getTheme']
    }
  },
  watch: {
    points: {
      deep: true,
      handler() {
        this.render()
      }
    },
    appTheme() {
      this.render()
    }
  },
  mounted() {
    this.initChart()
  },
  beforeUnmount() {
    this.disposeChart()
  },
  methods: {
    initChart() {
      if (!this.$refs.chartEl) return
      this.chart = echarts.init(this.$refs.chartEl)
      this.chart.on('legendselectchanged', (params) => {
        this.legendSelected = {...params.selected}
      })
      this.resizeObserver = new ResizeObserver(() => {
        if (this.chart) this.chart.resize()
      })
      this.resizeObserver.observe(this.$refs.chartEl)
      this.render()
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
    render() {
      if (!this.chart) return
      const points = (this.points || []).slice()
      const dark = this.appTheme === 'dark'
      const textColor = dark ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.65)'
      const gridColor = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'
      const times = points.map(p => p.t)
      this.chart.setOption({
        animation: false,
        color: ['#43a047', '#008dd2', '#ef6c00', '#8e24aa'],
        grid: {left: 44, right: 48, top: 34, bottom: 28},
        legend: {
          top: 0,
          textStyle: {color: textColor, fontSize: 11},
          itemWidth: 14,
          itemHeight: 8,
          selected: this.legendSelected || undefined,
          data: [
            this.$t('Camera CPU'),
            this.$t('Process CPU'),
            this.$t('Camera buffers'),
            this.$t('Process RSS')
          ]
        },
        tooltip: {
          trigger: 'axis',
          valueFormatter: (value) => value
        },
        xAxis: {
          type: 'time',
          min: times.length ? Math.min(...times) : undefined,
          max: times.length ? Math.max(...times) : undefined,
          axisLabel: {
            color: textColor,
            fontSize: 10,
            formatter: (value) => this.$moment(value).format('HH:mm:ss')
          },
          axisLine: {lineStyle: {color: gridColor}},
          splitLine: {show: false}
        },
        yAxis: [
          {
            type: 'value',
            name: '%',
            min: 0,
            axisLabel: {color: textColor, fontSize: 10},
            nameTextStyle: {color: textColor, fontSize: 10},
            splitLine: {lineStyle: {color: gridColor}}
          },
          {
            type: 'value',
            name: 'MB',
            min: 0,
            axisLabel: {color: textColor, fontSize: 10},
            nameTextStyle: {color: textColor, fontSize: 10},
            splitLine: {show: false}
          }
        ],
        series: [
          {
            name: this.$t('Camera CPU'),
            type: 'line',
            smooth: true,
            showSymbol: false,
            data: points.map(p => [p.t, p.cpu]),
            itemStyle: {color: '#43a047'},
            lineStyle: {width: 2, color: '#43a047'},
            areaStyle: {color: 'rgba(67,160,71,0.12)'}
          },
          {
            name: this.$t('Process CPU'),
            type: 'line',
            smooth: true,
            showSymbol: false,
            data: points.map(p => [p.t, p.process_cpu]),
            itemStyle: {color: '#008dd2'},
            lineStyle: {width: 1.5, color: '#008dd2', type: 'dashed'}
          },
          {
            name: this.$t('Camera buffers'),
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            showSymbol: false,
            data: points.map(p => [p.t, p.memory]),
            itemStyle: {color: '#ef6c00'},
            lineStyle: {width: 2, color: '#ef6c00'},
            areaStyle: {color: 'rgba(239,108,0,0.10)'}
          },
          {
            name: this.$t('Process RSS'),
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            showSymbol: false,
            data: points.map(p => [p.t, p.rss]),
            itemStyle: {color: '#8e24aa'},
            lineStyle: {width: 1.5, color: '#8e24aa', type: 'dashed'}
          }
        ]
      }, true)
    }
  }
}
</script>

<style scoped>
.metrics-chart {
  width: 100%;
}
</style>
