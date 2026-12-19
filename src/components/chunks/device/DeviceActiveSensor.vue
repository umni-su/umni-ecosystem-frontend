<script>
import SensorDateRangeFilter from '../SensorDateRangeFilter.vue'
import SensorHistoryChart from './SensorHistoryChart.vue'
import {createErrorNotification} from '../../../js/helpers/notificationHelper.js'
import ModalDialog from '../ModalDialog.vue'

const BINARY_COMPONENTS = ['switch', 'boolean', 'motion', 'contact', 'alarm', 'lock']

export default {
  name: 'DeviceActiveSensor',
  components: {
    ModalDialog,
    SensorDateRangeFilter,
    SensorHistoryChart
  },
  data() {
    return {
      activeSensor: null,
      fullscreen: false,
      src: null,
      cover: null,
      open: false,
      edit: false,
      history: null,
      historyLoading: false,
      preset: 'auto',
      anchorEnd: null,
      rangeDebounce: null,
      filter: {
        range: null
      },
      presets: [
        {key: 'auto', label: 'auto'},
        {key: '1h', label: '1h', amount: 1, unit: 'hours'},
        {key: '6h', label: '6h', amount: 6, unit: 'hours'},
        {key: '24h', label: '24h', amount: 24, unit: 'hours'},
        {key: '7d', label: '7d', amount: 7, unit: 'days'},
        {key: '30d', label: '30d', amount: 30, unit: 'days'}
      ]
    }
  },
  computed: {
    device() {
      return this.$store.getters['devices/getDevice']
    },
    sensor() {
      return this.$store.getters['getActiveSensor']
    },
    title() {
      return this.sensor?.visible_name !== null
          ? this.sensor?.visible_name?.toUpperCase()
          : this.sensor?.name?.toUpperCase()
    },
    appTheme() {
      return this.$store.getters['getTheme']
    },
    displayRange() {
      return this.filter.range ?? [null, null]
    },
    displayValue() {
      const value = this.sensor?.value
      if (value === null || value === undefined || value === '') return '—'
      const component = this.sensor?.ui_component
      if (BINARY_COMPONENTS.includes(component)) {
        const on = ['1', 'true', 'on', 'yes'].includes(String(value).toLowerCase())
        return on ? this.$t('On') : this.$t('Off')
      }
      const unit = this.sensor?.unit ? ` ${this.sensor.unit}` : ''
      return `${value}${unit}`
    },
    chartHeight() {
      return this.fullscreen ? 'calc(100vh - 270px)' : '420px'
    },
    statChips() {
      const data = this.history
      const stats = data?.stats
      const sensor = data?.sensor
      if (!stats || !sensor) return []
      const kind = sensor.kind
      const unit = sensor.unit ? ` ${sensor.unit}` : ''
      const format = (value) => {
        const num = Number(value)
        if (!Number.isFinite(num)) return value
        return Math.abs(num) >= 100
            ? num.toLocaleString(undefined, {maximumFractionDigits: 1})
            : num.toLocaleString(undefined, {maximumFractionDigits: 2})
      }
      const chips = []
      if (kind === 'numeric') {
        if (stats.min !== null && stats.min !== undefined) {
          chips.push({key: 'min', label: this.$t('Minimum'), value: `${format(stats.min)}${unit}`})
        }
        if (stats.max !== null && stats.max !== undefined) {
          chips.push({key: 'max', label: this.$t('Maximum'), value: `${format(stats.max)}${unit}`})
        }
        if (stats.avg !== null && stats.avg !== undefined) {
          chips.push({key: 'avg', label: this.$t('Average'), value: `${format(stats.avg)}${unit}`})
        }
      } else if (kind === 'binary') {
        if (stats.avg !== null && stats.avg !== undefined) {
          chips.push({key: 'active', label: this.$t('Active'), value: `${Math.round(stats.avg * 100)}%`})
        }
        chips.push({key: 'changes', label: this.$t('Changes'), value: String(stats.count ?? 0)})
      } else if (kind === 'enum' || kind === 'color') {
        chips.push({key: 'changes', label: this.$t('Changes'), value: String(stats.count ?? 0)})
      }
      return chips
    }
  },
  watch: {
    appTheme() {
      this.$nextTick(() => this.$refs.historyChart?.resize?.())
    },
    fullscreen() {
      this.$nextTick(() => this.$refs.historyChart?.resize?.())
    },
    sensor: {
      deep: true,
      handler(s) {
        const prev = this.activeSensor
        this.activeSensor = s
        if (s) {
          const wasOpen = this.open
          this.open = true
          if (wasOpen && prev?.id !== s.id) {
            this.resetAndLoad()
          }
        } else {
          this.open = false
        }
      }
    },
    open(val) {
      if (!val) {
        this.clearPendingRange()
        this.$store.commit('setActiveSensor', null)
        this.src = null
        this.history = null
        this.filter.range = null
        this.preset = 'auto'
        this.anchorEnd = null
      } else if (this.activeSensor) {
        if (this.activeSensor.photo !== null && this.activeSensor.photo !== undefined) {
          this.getCover()
        }
        this.resetAndLoad()
      }
    }
  },
  beforeUnmount() {
    this.clearPendingRange()
  },
  methods: {
    clearPendingRange() {
      if (this.rangeDebounce) {
        clearTimeout(this.rangeDebounce)
        this.rangeDebounce = null
      }
    },
    presetLabel(preset) {
      return preset.key === 'auto' ? this.$t('Latest') : preset.label
    },
    formatRangeValue(value) {
      return this.$moment(value).format('YYYY-MM-DD HH:mm')
    },
    async resetAndLoad() {
      this.clearPendingRange()
      this.history = null
      this.filter.range = null
      this.preset = 'auto'
      this.anchorEnd = null
      await this.loadHistory()
    },
    async loadHistory() {
      if (!this.sensor) return
      this.historyLoading = true
      try {
        const payload = {id: this.sensor.id}
        if (this.filter.range?.[0] && this.filter.range?.[1]) {
          payload.range = [this.filter.range[0], this.filter.range[1]]
        }
        const data = await this.$store.dispatch('getSensorHistory', payload)
        this.history = data
        if (data?.range) {
          if (this.preset === 'auto') {
            this.anchorEnd = this.formatRangeValue(data.range.end)
            this.filter.range = [
              this.formatRangeValue(data.range.start),
              this.formatRangeValue(data.range.end)
            ]
          } else if (!this.anchorEnd) {
            this.anchorEnd = this.formatRangeValue(data.range.end)
          }
        }
      } catch (e) {
        this.history = null
        const detail = e?.response?.data?.detail || e?.message || e
        this.$store.commit('addNotification', createErrorNotification(String(detail)))
      } finally {
        this.historyLoading = false
      }
    },
    async selectPreset(key) {
      this.clearPendingRange()
      this.preset = key
      if (key === 'auto') {
        this.filter.range = null
        await this.loadHistory()
        return
      }
      const preset = this.presets.find(p => p.key === key)
      if (!preset) return
      const end = this.anchorEnd ? this.$moment(this.anchorEnd) : this.$moment()
      const start = end.clone().subtract(preset.amount, preset.unit)
      this.anchorEnd = end.format('YYYY-MM-DD HH:mm')
      this.filter.range = [
        start.format('YYYY-MM-DD HH:mm'),
        end.format('YYYY-MM-DD HH:mm')
      ]
      await this.loadHistory()
    },
    onUpdateRange(range, meta = {}) {
      if (!Array.isArray(range) || !range[0] || !range[1]) return
      const start = this.$moment(range[0])
      const end = this.$moment(range[1])
      if (!start.isValid() || !end.isValid() || end.valueOf() <= start.valueOf()) return
      this.filter.range = [range[0], range[1]]
      if (!meta?.shifted) {
        this.preset = 'custom'
      }
      this.clearPendingRange()
      this.rangeDebounce = setTimeout(() => {
        this.rangeDebounce = null
        this.loadHistory()
      }, 250)
    },
    async refresh() {
      this.clearPendingRange()
      if (this.preset === 'auto') {
        this.filter.range = null
      }
      await this.loadHistory()
    },
    async saveSensor() {
      const form = new FormData()
      form.append('visible_name', this.activeSensor.visible_name ?? '')
      const cover = this.cover?.[0]
      if (cover) {
        form.append('cover', cover)
      }
      try {
        const saved = await this.$store.dispatch('sensors/updateSensor', {id: this.activeSensor.id, form})
        this.activeSensor.visible_name = saved.visible_name
        this.edit = false
        this.cover = null
        if (cover) {
          await this.getCover()
        }
      } catch (e) {
        const detail = e?.response?.data?.detail || e?.message || e
        this.$store.commit('addNotification', createErrorNotification(String(detail)))
      }
    },
    async getCover() {
      this.src = await this.$store.dispatch('devices/getDeviceSensorCover', {id: this.sensor.id, width: 200})
    }
  }
}
</script>

<template>
  <VBottomSheet
    v-model="open"
    :fullscreen="fullscreen"
  >
    <VCard
      v-if="sensor"
      rounded="0"
    >
      <VCardTitle class="pl-6 bg-primary d-flex align-center justify-space-between">
        <div class="d-flex align-center ga-2 text-h6">
          <VIcon
            v-if="sensor.icon"
            :icon="sensor.icon"
          />
          <span>{{ title }}</span>
          <VChip
            size="small"
            color="white"
            variant="flat"
            class="text-primary font-weight-medium"
          >
            {{ displayValue }}
          </VChip>
        </div>
        <div>
          <VBtn
            class="ml-2"
            color="default"
            icon="mdi-fullscreen"
            variant="text"
            density="comfortable"
            @click="fullscreen = !fullscreen"
          />
        </div>
      </VCardTitle>

      <VCardText class="pb-0">
        <div class="d-flex flex-wrap align-center justify-space-between ga-3">
          <div class="d-flex flex-wrap align-center ga-3">
            <VImg
              v-if="src !== null"
              rounded="pill"
              class="mr-1"
              :src="src"
              cover
              :width="40"
              :height="40"
              inline
            />
            <VBtnGroup
              variant="tonal"
              density="compact"
            >
              <VBtn
                v-for="p in presets"
                :key="p.key"
                size="small"
                :variant="preset === p.key ? 'flat' : 'text'"
                :color="preset === p.key ? 'primary' : 'default'"
                @click="selectPreset(p.key)"
              >
                {{ presetLabel(p) }}
              </VBtn>
            </VBtnGroup>
            <SensorDateRangeFilter
              :model-value="displayRange"
              @update:model-value="onUpdateRange"
            />
          </div>
          <div class="d-flex align-center">
            <VBtn
              icon="mdi-refresh"
              variant="text"
              density="comfortable"
              :loading="historyLoading"
              @click="refresh"
            />
            <VBtnGroup
              variant="plain"
              density="comfortable"
            >
              <VBtn
                icon="mdi-pencil"
                @click="edit = true"
              />
              <VBtn
                icon="mdi-trash-can"
                color="red"
              />
            </VBtnGroup>
          </div>
        </div>

        <div
          v-if="statChips.length > 0"
          class="d-flex flex-wrap ga-2 mt-3"
        >
          <VChip
            v-for="chip in statChips"
            :key="chip.key"
            size="small"
            variant="tonal"
            color="default"
          >
            <span class="text-medium-emphasis mr-1">{{ chip.label }}:</span>
            <strong>{{ chip.value }}</strong>
          </VChip>
        </div>
      </VCardText>

      <VCardText>
        <div :style="{height: chartHeight}">
          <SensorHistoryChart
            ref="historyChart"
            :data="history"
            :loading="historyLoading"
          />
        </div>
      </VCardText>
    </VCard>

    <ModalDialog
      v-model="edit"
      :title="$t('Sensor editing')"
    >
      <VTextField
        v-model="activeSensor.visible_name"
        :label="$t('Name')"
      />
      <VFileInput
        v-model="cover"
        class="mt-4"
        prepend-inner-icon="mdi-image"
        prepend-icon=""
        :label="$t('Upload cover')"
      />
      <template #actions>
        <VBtn
          :text="$t('Save')"
          prepend-icon="mdi-content-save"
          @click="saveSensor"
        />
      </template>
    </ModalDialog>
  </VBottomSheet>
</template>
