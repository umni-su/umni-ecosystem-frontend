<script>
import {createErrorNotification} from '../../../js/helpers/notificationHelper.js'

const BINARY_COMPONENTS = ['switch', 'boolean', 'lock', 'motion', 'contact', 'alarm']
const NUMERIC_COMPONENTS = ['setpoint', 'number', 'float', 'brightness', 'color_temp']

export default {
  name: 'DashboardSensorControl',
  props: {
    sensor: {
      type: Object,
      required: true
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      localValue: null,
      busy: false,
      editing: false
    }
  },
  computed: {
    component() {
      return String(this.sensor?.ui_component || '').toLowerCase()
    },
    isBinary() {
      return BINARY_COMPONENTS.includes(this.component)
    },
    isNumeric() {
      return NUMERIC_COMPONENTS.includes(this.component)
    },
    step() {
      return ['number', 'setpoint'].includes(this.component) ? 1 : 0.1
    }
  },
  watch: {
    'sensor.value': {
      immediate: true,
      handler(value) {
        if (!this.busy && !this.editing) {
          this.syncValue(value)
        }
      }
    }
  },
  methods: {
    parseBinary(value) {
      if (typeof value === 'boolean') {
        return value
      }
      if (typeof value === 'number') {
        return value !== 0
      }
      return ['1', 'true', 'on', 'yes', 'open'].includes(String(value ?? '').toLowerCase())
    },
    syncValue(value) {
      if (this.isBinary) {
        this.localValue = this.parseBinary(value)
      } else if (this.isNumeric) {
        const number = Number(value)
        this.localValue = value !== null && value !== undefined && value !== '' && Number.isFinite(number)
          ? number
          : null
      }
    },
    async send(value) {
      if (this.busy || this.disabled) {
        return false
      }
      this.busy = true
      try {
        await this.$store.dispatch('sensors/setSensorState', {
          id: this.sensor.id,
          value
        })
        return true
      } catch (e) {
        const detail = e?.response?.data?.detail ?? e?.message ?? String(e)
        this.$store.commit('addNotification', createErrorNotification(
          typeof detail === 'string' ? detail : JSON.stringify(detail)
        ))
        this.syncValue(this.sensor.value)
        return false
      } finally {
        this.busy = false
      }
    },
    async setBinary(value) {
      const previous = this.localValue
      this.localValue = Boolean(value)
      const ok = await this.send(Boolean(value))
      if (!ok) {
        this.localValue = previous
      }
    },
    onNumericBlur() {
      this.editing = false
      this.applyNumeric()
    },
    async applyNumeric() {
      if (this.localValue === null || this.localValue === undefined || this.localValue === '') {
        this.syncValue(this.sensor.value)
        return
      }
      const value = Number(this.localValue)
      if (!Number.isFinite(value)) {
        this.syncValue(this.sensor.value)
        return
      }
      if (String(value) === String(this.sensor.value ?? '')) {
        return
      }
      const ok = await this.send(value)
      if (!ok) {
        this.syncValue(this.sensor.value)
      }
    }
  }
}
</script>

<template>
  <div
    v-if="isBinary || isNumeric"
    class="dash-sensor-control dash-widget__interactive"
    @click.stop
    @pointerdown.stop
  >
    <VSwitch
      v-if="isBinary"
      :model-value="Boolean(localValue)"
      :disabled="busy || disabled"
      color="primary"
      density="compact"
      hide-details
      @update:model-value="setBinary"
    />
    <VTextField
      v-else
      v-model.number="localValue"
      class="dash-sensor-control__input"
      type="number"
      :step="step"
      :suffix="sensor.unit || undefined"
      :disabled="busy || disabled"
      density="compact"
      variant="outlined"
      hide-details
      @focus="editing = true"
      @keyup.enter="$event.target.blur()"
      @blur="onNumericBlur"
    />
  </div>
</template>

<style scoped>
.dash-sensor-control {
  display: flex;
  align-items: center;
}

.dash-sensor-control__input {
  width: 96px;
  min-width: 96px;
}
</style>
