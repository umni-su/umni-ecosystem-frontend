<script>
export default {
  name: 'ActionDeviceForm',
  props: {
    modelValue: {
      type: Object,
      default: () => ({operations: []})
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      opItems: [
        {title: this.$t('Set value'), value: 'set'},
        {title: this.$t('Toggle'), value: 'toggle'},
        {title: this.$t('Turn on'), value: 'on'},
        {title: this.$t('Turn off'), value: 'off'}
      ]
    }
  },
  computed: {
    devices() {
      return this.$store.getters['devices/getDevices'] || []
    },
    sensorOptions() {
      const options = []
      for (const device of this.devices) {
        for (const sensor of (device.sensors || [])) {
          if (!sensor.writable) continue
          const title = `${device.title || device.name}: ${sensor.visible_name || sensor.name || sensor.identifier}`
          options.push({
            title,
            subtitle: sensor.identifier || sensor.name,
            value: sensor.id,
            sensor
          })
        }
      }
      return options
    },
    operations() {
      if (!Array.isArray(this.modelValue.operations)) {
        this.modelValue.operations = []
      }
      return this.modelValue.operations
    }
  },
  async created() {
    if (this.devices.length === 0) {
      await this.$store.dispatch('devices/getDevices')
    }
  },
  methods: {
    addOperation() {
      this.operations.push({sensor_id: null, op: 'set', value: null})
      this.$emit('update:model-value', {...this.modelValue, operations: this.operations})
    },
    removeOperation(index) {
      this.operations.splice(index, 1)
      this.$emit('update:model-value', {...this.modelValue, operations: this.operations})
    },
    findSensor(sensorId) {
      return this.sensorOptions.find(item => item.value === sensorId)?.sensor || null
    },
    sensorComponent(sensorId) {
      const sensor = this.findSensor(sensorId)
      return sensor?.ui_component || 'string'
    },
    sensorValues(sensorId) {
      const sensor = this.findSensor(sensorId)
      const values = sensor?.options?.values
      if (Array.isArray(values)) return values.map(v => ({title: String(v), value: v}))
      if (values && typeof values === 'object') {
        return Object.keys(values).map(v => ({title: String(v), value: v}))
      }
      if (typeof values === 'string') {
        const trimmed = values.trim().replace(/^\[/, '').replace(/\]$/, '')
        return trimmed.split(',').map(v => v.trim().replace(/^"|"$/g, '')).filter(Boolean)
          .map(v => ({title: v, value: v}))
      }
      return []
    },
    isSwitch(sensorId) {
      return ['switch', 'light', 'lock', 'boolean'].includes(this.sensorComponent(sensorId))
    },
    isEnum(sensorId) {
      return this.sensorValues(sensorId).length > 0
    },
    isNumeric(sensorId) {
      return ['setpoint', 'number', 'float', 'brightness'].includes(this.sensorComponent(sensorId))
    },
    onSensorChange(op) {
      const sensor = this.findSensor(op.sensor_id)
      if (!sensor) return
      if (this.isSwitch(op.sensor_id)) {
        op.value = false
      } else if (this.isEnum(op.sensor_id)) {
        op.value = this.sensorValues(op.sensor_id)[0]?.value ?? null
      } else {
        op.value = sensor.value ?? null
      }
    }
  }
}
</script>

<template>
  <VSheet>
    <VSheet
      v-for="(op, index) in operations"
      :key="index"
      class="mb-4 pa-3 rounded border"
    >
      <VRow align="center">
        <VCol
          cols="12"
          md="5"
        >
          <VSelect
            v-model="op.sensor_id"
            :items="sensorOptions"
            item-title="title"
            item-value="value"
            :label="$t('Sensor')"
            @update:model-value="onSensorChange(op)"
          >
            <template #item="{props, item}">
              <VListItem
                v-bind="props"
                :title="item.raw.title"
                :subtitle="item.raw.subtitle"
              />
            </template>
          </VSelect>
        </VCol>
        <VCol
          cols="8"
          md="4"
        >
          <VSelect
            v-model="op.op"
            :items="opItems"
            item-title="title"
            item-value="value"
            :label="$t('Operation')"
          />
        </VCol>
        <VCol
          cols="4"
          md="3"
          class="text-right"
        >
          <VBtn
            icon="mdi-delete-outline"
            color="error"
            variant="text"
            density="comfortable"
            @click="removeOperation(index)"
          />
        </VCol>
      </VRow>
      <VSheet
        v-if="op.op === 'set' && op.sensor_id"
        class="mt-2"
      >
        <VSwitch
          v-if="isSwitch(op.sensor_id)"
          v-model="op.value"
          :label="$t('Value')"
          color="primary"
          hide-details
        />
        <VSelect
          v-else-if="isEnum(op.sensor_id)"
          v-model="op.value"
          :items="sensorValues(op.sensor_id)"
          item-title="title"
          item-value="value"
          :label="$t('Value')"
        />
        <VTextField
          v-else
          v-model="op.value"
          :type="isNumeric(op.sensor_id) ? 'number' : 'text'"
          :label="$t('Value')"
        />
      </VSheet>
    </VSheet>
    <VBtn
      prepend-icon="mdi-plus"
      variant="tonal"
      :text="$t('Add sensor action')"
      @click="addOperation"
    />
  </VSheet>
</template>
