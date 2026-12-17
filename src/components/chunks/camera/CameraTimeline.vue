<template>
  <VSheet
    class="timeline-container pa-3"
    color="transparent"
  >
    <div class="d-flex flex-wrap align-center ga-2 mb-2">
      <div class="d-flex flex-wrap ga-1">
        <VChip
          v-for="kind in legend"
          :key="kind.type"
          size="x-small"
          variant="tonal"
          :color="kind.color"
        >
          <VIcon
            start
            size="12"
            :icon="kind.icon"
          />
          {{ kind.label }}
        </VChip>
      </div>
      <VSpacer />
      <div class="d-flex ga-1">
        <VBtn
          v-for="option in rangeOptions"
          :key="option.minutes"
          size="x-small"
          variant="tonal"
          @click="setRange(option.minutes)"
        >
          {{ option.label }}
        </VBtn>
        <VBtn
          size="x-small"
          variant="tonal"
          color="primary"
          prepend-icon="mdi-crosshairs-gps"
          :text="$t('To event')"
          @click="focusEvent"
        />
      </div>
    </div>
    <VProgressLinear
      v-if="loading"
      indeterminate
      height="2"
      color="primary"
    />
    <div
      ref="wrapEl"
      class="timeline-chart-wrap"
      :style="{height: height + 'px', cursor: overClip ? 'pointer' : 'grab'}"
      @mousedown.capture="onTimelineMouseDown"
      @mousemove="onTimelineMouseMove"
      @click.capture="onTimelineClick"
    >
      <div
        ref="chartEl"
        class="timeline-chart"
        :style="{height: height + 'px'}"
      />
      <div class="timeline-thumbs-layer">
        <div
          v-for="thumb in overlayThumbs"
          :key="'overlay-' + thumb.id"
          class="timeline-thumb-clip"
          :class="{selected: thumb.selected}"
          :style="{
            left: thumb.x + 'px',
            top: thumb.y + 'px',
            width: thumb.width + 'px',
            height: thumb.height + 'px',
            borderColor: thumb.borderColor,
            opacity: thumb.selected ? 1 : 0.86,
          }"
        >
          <img
            v-if="thumb.url"
            :src="thumb.url"
            alt=""
          >
        </div>
      </div>
    </div>
    <div
      v-if="!loading && clips.length === 0"
      class="text-caption text-medium-emphasis text-center py-2"
    >
      {{ $t('No events in this time range') }}
    </div>
  </VSheet>
</template>

<script>
import * as echarts from 'echarts'

const TYPE_COLORS = {
  1: '#43a047',
  2: '#78909c',
  3: '#e53935',
  4: '#fb8c00'
}

export default {
  name: 'CameraTimeline',
  props: {
    event: {
      type: Object,
      required: true
    },
    height: {
      type: Number,
      default: 190
    }
  },
  data() {
    return {
      chart: null,
      resizeObserver: null,
      clips: [],
      thumbs: {},
      overlayThumbs: [],
      clickZones: [],
      overClip: false,
      dragStart: null,
      pendingThumbs: new Set(),
      loading: false,
      settingOption: false,
      zoomTimer: null,
      loadedStart: 0,
      loadedEnd: 0,
      visibleStart: 0,
      visibleEnd: 0,
      rangeOptions: [
        {minutes: 1, label: '1m'},
        {minutes: 5, label: '5m'},
        {minutes: 15, label: '15m'},
        {minutes: 60, label: '1h'},
        {minutes: 240, label: '4h'}
      ]
    }
  },
  computed: {
    playback() {
      return this.$store.getters['getPlayback']
    },
    appTheme() {
      return this.$store.getters['getTheme']
    },
    legend() {
      return [
        {type: 1, color: 'success', icon: 'mdi-video', label: this.$t('Continuous video')},
        {type: 2, color: 'grey', icon: 'mdi-camera', label: this.$t('Screenshots')},
        {type: 3, color: 'error', icon: 'mdi-motion-sensor', label: this.$t('Motion video')},
        {type: 4, color: 'warning', icon: 'mdi-image-multiple', label: this.$t('Motion screenshots')}
      ]
    },

  },
  watch: {
    event(newEvent, oldEvent) {
      this.onEventChanged(newEvent, oldEvent)
    },
    playback: {
      deep: true,
      handler() {
        this.updatePlaybackMarker()
      }
    },
    appTheme() {
      this.render()
    }
  },
  async mounted() {
    this.initChart()
    await this.initTimeline()
  },
  beforeUnmount() {
    this.disposeChart()
  },
  methods: {
    typeLabel(type) {
      switch (Number(type)) {
      case 1: return this.$t('Continuous video')
      case 2: return this.$t('Screenshots')
      case 3: return this.$t('Motion video')
      case 4: return this.$t('Motion screenshots')
      default: return this.$t('Event')
      }
    },
    typeColor(type) {
      return TYPE_COLORS[Number(type)] || TYPE_COLORS[3]
    },
    eventStartMs(clip) {
      return new Date(clip.start).getTime()
    },
    eventEndMs(clip) {
      const start = this.eventStartMs(clip)
      if (!clip.end) return start
      return Math.max(start, new Date(clip.end).getTime())
    },
    initChart() {
      if (!this.$refs.chartEl) return
      this.chart = echarts.init(this.$refs.chartEl)
      this.chart.on('datazoom', () => {
        if (this.settingOption) return
        this.syncVisibleFromChart()
        this.layoutOverlay()
        if (this.zoomTimer) clearTimeout(this.zoomTimer)
        this.zoomTimer = setTimeout(() => this.handleZoom(), 180)
      })
      this.chart.on('finished', () => this.layoutOverlay())
      this.resizeObserver = new ResizeObserver(() => {
        if (this.chart) {
          this.chart.resize()
          this.layoutOverlay()
        }
      })
      this.resizeObserver.observe(this.$refs.chartEl)
    },
    disposeChart() {
      if (this.zoomTimer) {
        clearTimeout(this.zoomTimer)
        this.zoomTimer = null
      }
      if (this.resizeObserver) {
        this.resizeObserver.disconnect()
        this.resizeObserver = null
      }
      if (this.chart) {
        this.chart.dispose()
        this.chart = null
      }
    },
    syncVisibleFromChart() {
      if (!this.chart) return false
      const option = this.chart.getOption()
      const dz = option.dataZoom?.[0]
      if (!dz) return false
      const start = Number(dz.startValue)
      const end = Number(dz.endValue)
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        return false
      }
      this.visibleStart = start
      this.visibleEnd = end
      return true
    },
    async onEventChanged(newEvent, oldEvent) {
      if (!newEvent) return
      const newCameraId = newEvent.camera?.id
      const oldCameraId = oldEvent?.camera?.id
      const initialized = this.chart && oldEvent && this.visibleEnd > this.visibleStart
      if (!initialized || !oldCameraId || newCameraId !== oldCameraId) {
        await this.initTimeline()
        return
      }
      if (oldEvent.id === newEvent.id) {
        // Обновились детали того же события — не сбрасываем зум и период
        this.layoutOverlay()
        return
      }
      // Выбрано другое событие той же камеры: сохраняем масштаб (span).
      // Если событие уже в видимом окне — период вообще не двигаем.
      const start = newEvent.start ? new Date(newEvent.start).getTime() : Date.now()
      const end = newEvent.end ? new Date(newEvent.end).getTime() : start
      const center = start + Math.max(0, end - start) / 2
      const span = this.visibleEnd - this.visibleStart
      const margin = span * 0.04
      if (end < this.visibleStart + margin || start > this.visibleEnd - margin) {
        this.visibleStart = center - span / 2
        this.visibleEnd = center + span / 2
        if (this.visibleStart < this.loadedStart || this.visibleEnd > this.loadedEnd) {
          const loadSpan = Math.max(span, end - start + 60000)
          await this.loadEvents(this.visibleStart - loadSpan, this.visibleEnd + loadSpan)
        }
      }
      this.render()
      this.loadThumbsForRange()
    },
    async initTimeline() {
      const start = this.event?.start ? new Date(this.event.start).getTime() : Date.now()
      const end = this.event?.end ? new Date(this.event.end).getTime() : start
      const anchor = start + Math.max(0, end - start) / 2
      const eventSpan = end - start
      // Достаточно близкий масштаб, чтобы 5-секундные клипы были видны
      // с мини-превью; для длинных записей показываем событие целиком + запас.
      const span = Math.max(2 * 60 * 1000, eventSpan + 60 * 1000)
      const half = span / 2
      this.visibleStart = anchor - half
      this.visibleEnd = anchor + half
      this.loadedStart = this.visibleStart - span
      this.loadedEnd = this.visibleEnd + span
      await this.loadEvents(this.loadedStart, this.loadedEnd)
      this.render()
    },
    async loadEvents(startMs, endMs) {
      if (!this.event?.camera?.id) return
      this.loading = true
      try {
        this.clips = await this.$store.dispatch('getCameraTimeline', {
          id: this.event.camera.id,
          start: new Date(startMs).toISOString(),
          end: new Date(endMs).toISOString()
        }) || []
        this.loadedStart = startMs
        this.loadedEnd = endMs
        this.loadThumbsForRange()
      } finally {
        this.loading = false
      }
    },
    handleZoom() {
      if (!this.chart) return
      if (!this.syncVisibleFromChart()) return
      const start = this.visibleStart
      const end = this.visibleEnd
      const span = Math.max(1, end - start)
      const margin = span * 0.15
      const needStart = start < this.loadedStart + margin
      const needEnd = end > this.loadedEnd - margin
      if (needStart || needEnd) {
        const loadStart = Math.min(this.loadedStart, start - span)
        const loadEnd = Math.max(this.loadedEnd, end + span)
        this.loadEvents(loadStart, loadEnd).then(() => this.render())
      } else {
        this.loadThumbsForRange()
        this.layoutOverlay()
      }
    },
    async loadThumbsForRange() {
      const ids = []
      for (const clip of this.clips) {
        const s = this.eventStartMs(clip)
        const e = this.eventEndMs(clip)
        if (e < this.visibleStart || s > this.visibleEnd) continue
        if (!this.thumbs[clip.id] && !this.pendingThumbs.has(clip.id)) {
          ids.push(clip.id)
        }
        if (ids.length >= 60) break
      }
      if (!ids.length) return
      ids.forEach(id => this.pendingThumbs.add(id))
      await Promise.allSettled(ids.map(async (id) => {
        try {
          const url = await this.$store.dispatch('getCameraEventScreenshot', {id, type: 'thumb'})
          if (url) {
            this.thumbs[id] = {url}
          }
        } catch (e) {
          // thumbnail may not be available yet
        } finally {
          this.pendingThumbs.delete(id)
        }
      }))
      // Не перерисовываем ECharts целиком: иначе можно сбросить текущий
      // зум/период, пока пользователь двигает таймлайн. Обновляем только
      // DOM-слой превью.
      this.layoutOverlay()
    },
    render() {
      if (!this.chart) return
      const dark = this.appTheme === 'dark'
      const textColor = dark ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.65)'
      const gridColor = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'
      const selectedId = this.event?.id
      const data = this.clips.map((clip) => {
        const startMs = this.eventStartMs(clip)
        const endMs = this.eventEndMs(clip)
        return {
          value: [startMs, endMs, 0],
          clip: {
            id: clip.id,
            type: Number(clip.type),
            start: clip.start,
            end: clip.end,
            duration: clip.duration,
            areaName: clip.area?.name || null,
            recordingPath: clip.recording?.path || null
          }
        }
      })

      const option = {
        animation: false,
        grid: {left: 12, right: 12, top: 10, bottom: 62},
        tooltip: {
          trigger: 'item',
          confine: true,
          backgroundColor: dark ? '#1e1e1e' : '#ffffff',
          borderColor: gridColor,
          textStyle: {color: dark ? '#fff' : '#222', fontSize: 12},
          formatter: (params) => this.tooltipHtml(params)
        },
        xAxis: {
          type: 'time',
          axisLabel: {
            color: textColor,
            fontSize: 10,
            hideOverlap: true,
            formatter: (value) => this.$moment(value).format('HH:mm')
          },
          axisLine: {lineStyle: {color: gridColor}},
          splitLine: {show: true, lineStyle: {color: gridColor, opacity: 0.6}},
          axisPointer: {show: true, label: {formatter: (p) => this.$moment(p.value).format('DD.MM HH:mm:ss')}}
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 1,
          show: false
        },
        dataZoom: [
          {
            type: 'inside',
            xAxisIndex: 0,
            filterMode: 'none',
            // Обычный drag перетаскивает таймлайн; клик без смещения
            // (порог в onTimelineClick) открывает событие.
            moveOnMouseMove: true,
            zoomOnMouseWheel: true,
            startValue: this.visibleStart,
            endValue: this.visibleEnd
          },
          {
            type: 'slider',
            xAxisIndex: 0,
            filterMode: 'none',
            height: 24,
            bottom: 8,
            startValue: this.visibleStart,
            endValue: this.visibleEnd,
            borderColor: gridColor,
            textStyle: {color: textColor, fontSize: 10},
            fillerColor: dark ? 'rgba(0,141,210,0.25)' : 'rgba(0,141,210,0.15)'
          }
        ],
        series: [
          {
            type: 'custom',
            clip: true,
            encode: {x: [0, 1], y: 2},
            data,
            renderItem: (params, api) => this.renderClip(params, api, selectedId)
          },
          {
            name: 'playback',
            type: 'line',
            data: [],
            silent: true,
            symbol: 'none',
            lineStyle: {opacity: 0},
            markLine: {
              symbol: 'none',
              silent: true,
              animation: false,
              lineStyle: {color: '#e53935', width: 2, type: 'solid'},
              label: {show: false},
              data: []
            }
          }
        ]
      }
      this.settingOption = true
      this.chart.setOption(option, true)
      this.settingOption = false
      this.updatePlaybackMarker()
      this.$nextTick(() => this.layoutOverlay())
    },
    renderClip(params, api, selectedId) {
      const clip = params.data?.clip
      if (!clip) return null
      const startMs = api.value(0)
      const endMs = api.value(1)
      const start = api.coord([startMs, 0.5])
      const end = api.coord([endMs, 0.5])
      const cs = params.coordSys
      const height = Math.max(34, cs.height * 0.66)
      const y = cs.y + (cs.height - height) / 2
      const rawWidth = end[0] - start[0]
      if (rawWidth < 4) {
        // Очень короткое событие на широком диапазоне: рисуем заметный
        // маркер, иначе оно превращается в незаметную долю пикселя.
        const cx = start[0]
        if (cx < cs.x - 8 || cx > cs.x + cs.width + 8) return null
        const cy = y + height / 2
        return {
          type: 'group',
          children: [{
            type: 'circle',
            shape: {cx, cy, r: clip.id === selectedId ? 6.5 : 5.5},
            style: {
              fill: color,
              stroke: clip.id === selectedId
                ? (this.appTheme === 'dark' ? '#ffffff' : '#111111')
                : 'rgba(255,255,255,0.8)',
              lineWidth: clip.id === selectedId ? 2 : 1.5
            }
          }]
        }
      }
      const minWidth = 8
      const width = Math.max(minWidth, rawWidth)
      let x = rawWidth < minWidth ? start[0] - minWidth / 2 : start[0]
      if (x + width < cs.x || x > cs.x + cs.width) return null
      const color = this.typeColor(clip.type)
      const isSelected = clip.id === selectedId
      const children = []
      children.push({
        type: 'rect',
        shape: {x, y, width, height, r: 4},
        style: {
          fill: color,
          opacity: isSelected ? 0.95 : 0.72,
          stroke: isSelected ? (this.appTheme === 'dark' ? '#ffffff' : '#111111') : 'rgba(255,255,255,0.35)',
          lineWidth: isSelected ? 2 : 1
        }
      })
      if (width >= 46) {
        children.push({
          type: 'text',
          style: {
            text: `#${clip.id}`,
            x: x + width / 2,
            y: y + height / 2,
            fill: '#ffffff',
            fontSize: 10,
            align: 'center',
            verticalAlign: 'middle'
          }
        })
      }
      return {type: 'group', children}
    },
    layoutOverlay() {
      if (!this.chart || !this.$refs.chartEl) {
        this.overlayThumbs = []
        this.clickZones = []
        return
      }
      const width = this.chart.getWidth()
      const height = this.chart.getHeight()
      const gridTop = 10
      const gridBottom = 62
      const gridHeight = Math.max(1, height - gridTop - gridBottom)
      const clipHeight = Math.max(34, gridHeight * 0.66)
      const clipTop = gridTop + (gridHeight - clipHeight) / 2
      const selectedId = this.event?.id
      const result = []
      const zones = []
      for (const clip of this.clips) {
        const startMs = this.eventStartMs(clip)
        const endMs = this.eventEndMs(clip)
        let x1 = this.chart.convertToPixel({xAxisIndex: 0}, startMs)
        let x2 = this.chart.convertToPixel({xAxisIndex: 0}, endMs)
        if (!Number.isFinite(x1) || !Number.isFinite(x2)) continue
        if (x2 < 0 || x1 > width) continue
        const rawWidth = x2 - x1
        const isMarker = rawWidth < 4
        let zx
        let zw
        if (isMarker) {
          zx = x1 - 9
          zw = 18
        } else {
          const clipWidth = Math.max(8, rawWidth)
          zx = rawWidth < 8 ? x1 - 4 : x1
          zw = clipWidth
        }
        const left = Math.max(0, zx)
        const right = Math.min(width, zx + zw)
        const visibleWidth = right - left
        if (visibleWidth <= 1) continue
        zones.push({
          id: clip.id,
          x: left,
          y: clipTop,
          width: visibleWidth,
          height: clipHeight
        })
        const url = this.thumbs[clip.id]?.url
        if (isMarker || !url || zw < 24 || visibleWidth < 16) continue
        const color = this.typeColor(clip.type)
        const selected = clip.id === selectedId
        result.push({
          id: clip.id,
          url,
          x: left,
          y: clipTop,
          width: visibleWidth,
          height: clipHeight,
          selected,
          borderColor: selected ? (this.appTheme === 'dark' ? '#ffffff' : '#111111') : color
        })
      }
      this.overlayThumbs = result
      this.clickZones = zones
    },
    onTimelineMouseDown(event) {
      this.dragStart = {x: event.clientX, y: event.clientY}
    },
    timelinePoint(event) {
      const el = this.$refs.wrapEl || this.$refs.chartEl
      const rect = el.getBoundingClientRect()
      return {x: event.clientX - rect.left, y: event.clientY - rect.top}
    },
    findClipZone(x, y) {
      let best = null
      for (const zone of this.clickZones) {
        if (x < zone.x || x > zone.x + zone.width) continue
        if (y < zone.y || y > zone.y + zone.height) continue
        const distance = Math.abs(x - (zone.x + zone.width / 2))
        if (!best || distance < best.distance) {
          best = {id: zone.id, distance}
        }
      }
      return best
    },
    onTimelineMouseMove(event) {
      if (event.buttons) {
        this.overClip = false
        return
      }
      const point = this.timelinePoint(event)
      this.overClip = !!this.findClipZone(point.x, point.y)
    },
    onTimelineClick(event) {
      const start = this.dragStart
      this.dragStart = null
      if (start && (Math.abs(event.clientX - start.x) > 5 || Math.abs(event.clientY - start.y) > 5)) {
        // Это было перетаскивание таймлайна, а не клик по клипу
        return
      }
      if (event.shiftKey) return
      const point = this.timelinePoint(event)
      const zone = this.findClipZone(point.x, point.y)
      if (zone) {
        this.$router.push({name: 'event', params: {id: zone.id}})
      }
    },
    tooltipHtml(params) {
      const clip = params.data?.clip
      if (!clip) return ''
      const start = this.$moment(clip.start)
      const end = clip.end ? this.$moment(clip.end) : start
      const duration = clip.duration != null ? `${Number(clip.duration).toFixed(1)} ${this.$t('sec')}` : ''
      const thumb = this.thumbs[clip.id]?.url
      const img = thumb
        ? `<img src="${thumb}" style="width:100%;max-width:240px;border-radius:6px;margin:6px 0;display:block" />`
        : ''
      return `
        <div style="min-width:180px;max-width:260px">
          <div style="font-weight:600;margin-bottom:2px">${this.typeLabel(clip.type)} #${clip.id}</div>
          ${clip.areaName ? `<div style="opacity:0.8;margin-bottom:2px">${clip.areaName}</div>` : ''}
          ${img}
          <div>${start.format('DD.MM.YYYY HH:mm:ss Z')}</div>
          ${clip.end ? `<div>${end.format('DD.MM.YYYY HH:mm:ss Z')}</div>` : ''}
          ${duration ? `<div>${this.$t('Duration')}: ${duration}</div>` : ''}
        </div>
      `
    },
    updatePlaybackMarker() {
      if (!this.chart) return
      const date = this.playback?.date ? new Date(this.playback.date).getTime() : null
      this.chart.setOption({
        series: [
          {},
          {
            markLine: {
              data: date ? [{xAxis: date}] : []
            }
          }
        ]
      })
    },
    async setRange(minutes) {
      if (!this.event?.start) return
      const start = new Date(this.event.start).getTime()
      const end = this.event?.end ? new Date(this.event.end).getTime() : start
      const center = start + Math.max(0, end - start) / 2
      const span = Math.max(60000, minutes * 60 * 1000)
      const half = span / 2
      this.visibleStart = center - half
      this.visibleEnd = center + half
      if (this.visibleStart < this.loadedStart + span * 0.15 || this.visibleEnd > this.loadedEnd - span * 0.15) {
        await this.loadEvents(this.visibleStart - span, this.visibleEnd + span)
      }
      this.render()
    },
    async focusEvent() {
      if (!this.event?.start) return
      const start = new Date(this.event.start).getTime()
      const end = this.event?.end ? new Date(this.event.end).getTime() : start
      const center = start + Math.max(0, end - start) / 2
      const eventSpan = end - start
      const span = Math.max(2 * 60 * 1000, eventSpan + 60 * 1000)
      this.visibleStart = center - span / 2
      this.visibleEnd = center + span / 2
      if (this.visibleStart < this.loadedStart || this.visibleEnd > this.loadedEnd) {
        await this.loadEvents(this.visibleStart - span, this.visibleEnd + span)
      }
      this.render()
    }
  }
}
</script>

<style scoped>
.timeline-container {
  width: 100%;
  position: relative;
}

.timeline-chart-wrap {
  position: relative;
  width: 100%;
  overflow: hidden;
}

.timeline-chart {
  width: 100%;
}

.timeline-thumbs-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 3;
}

.timeline-thumb-clip {
  position: absolute;
  box-sizing: border-box;
  border-style: solid;
  border-width: 1.5px;
  border-radius: 4px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.35);
}

.timeline-thumb-clip.selected {
  border-width: 2px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.25);
}

.timeline-thumb-clip img {
  display: block;
  height: 100%;
  width: auto;
  max-width: none;
  object-fit: contain;
}
</style>
