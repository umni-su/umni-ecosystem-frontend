<script>
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

const DEFAULT_ROLE = {
  camera: 'eye',
  camera_area: 'zone',
  sensor: 'presence',
  device: 'controller'
}

export default {
  name: 'PresenceBindingForm',
  props: {
    zoneId: {
      type: Number,
      required: true
    },
    binding: {
      type: Object,
      default: null
    },
    cameras: {
      type: Array,
      default: () => []
    },
    devices: {
      type: Array,
      default: () => []
    }
  },
  emits: ['saved', 'cancel'],
  data() {
    return {
      saving: false,
      form: {
        entity_type: 'camera',
        entity_id: null,
        role: 'eye',
        active: true
      }
    }
  },
  computed: {
    isEdit() {
      return !!this.binding?.id
    },
    entityTypes() {
      return [
        {value: 'camera', title: this.$t('Presence entity camera')},
        {value: 'camera_area', title: this.$t('Presence entity camera area')},
        {value: 'sensor', title: this.$t('Presence entity sensor')},
        {value: 'device', title: this.$t('Presence entity device')}
      ]
    },
    roles() {
      return [
        {value: 'eye', title: this.$t('Presence role eye')},
        {value: 'zone', title: this.$t('Presence role zone')},
        {value: 'presence', title: this.$t('Presence role presence')},
        {value: 'door', title: this.$t('Presence role door')},
        {value: 'environment', title: this.$t('Presence role environment')},
        {value: 'actuator', title: this.$t('Presence role actuator')},
        {value: 'indicator', title: this.$t('Presence role indicator')},
        {value: 'controller', title: this.$t('Presence role controller')}
      ]
    },
    entityOptions() {
      if (this.form.entity_type === 'camera') {
        return this.cameras.map(camera => ({
          value: camera.id,
          title: `${camera.name}${camera.online ? '' : ' · ' + this.$t('Offline')}`
        }))
      }
      if (this.form.entity_type === 'camera_area') {
        return this.cameras.flatMap(camera =>
          (camera.areas || []).map(area => ({
            value: area.id,
            title: `${camera.name} · ${area.name}`
          }))
        )
      }
      if (this.form.entity_type === 'sensor') {
        return this.devices.flatMap(device =>
          (device.sensors || []).map(sensor => ({
            value: sensor.id,
            title: `${device.title || device.name} · ${sensor.visible_name || sensor.name || sensor.identifier || sensor.id}`
          }))
        )
      }
      return this.devices.map(device => ({
        value: device.id,
        title: `${device.title || device.name}${device.online ? '' : ' · ' + this.$t('Offline')}`
      }))
    }
  },
  created() {
    if (this.binding) {
      this.form = {
        entity_type: this.binding.entity_type,
        entity_id: this.binding.entity_id,
        role: this.binding.role,
        active: this.binding.active !== false
      }
    }
  },
  methods: {
    changeEntityType(type) {
      this.form.entity_type = type
      this.form.entity_id = null
      this.form.role = DEFAULT_ROLE[type] || 'presence'
    },
    async save() {
      if (!this.form.entity_id || this.saving) {
        return
      }
      this.saving = true
      const payload = {
        entity_type: this.form.entity_type,
        entity_id: this.form.entity_id,
        role: this.form.role,
        active: this.form.active,
        settings: this.binding?.settings || {}
      }
      try {
        if (this.isEdit) {
          await this.$store.dispatch('presence/updateBinding', {
            zoneId: this.zoneId,
            bindingId: this.binding.id,
            data: payload
          })
        } else {
          await this.$store.dispatch('presence/addBinding', {
            zoneId: this.zoneId,
            data: payload
          })
        }
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Presence component saved')))
        this.$emit('saved')
      } catch (e) {
        const detail = e?.response?.data?.detail
        this.$store.commit('addNotification', createErrorNotification(
          typeof detail === 'string' ? detail : this.$t('Failed to save presence component')
        ))
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<template>
  <VForm @submit.prevent="save">
    <VSelect
      :model-value="form.entity_type"
      :label="$t('Presence component type')"
      @update:model-value="changeEntityType"
      :items="entityTypes"
      item-value="value"
      item-title="title"
      :disabled="isEdit"
      prepend-inner-icon="mdi-puzzle-outline"
    />
    <VSelect
      v-model="form.entity_id"
      class="mt-3"
      :label="$t('Presence component')"
      :items="entityOptions"
      item-value="value"
      item-title="title"
      :no-data-text="$t('Nothing found')"
      prepend-inner-icon="mdi-format-list-bulleted"
    />
    <VSelect
      v-model="form.role"
      class="mt-3"
      :label="$t('Presence role')"
      :items="roles"
      item-value="value"
      item-title="title"
      prepend-inner-icon="mdi-tag-multiple-outline"
    />
    <VSwitch
      v-model="form.active"
      class="mt-2"
      :label="$t('Active')"
      color="primary"
      hide-details
    />
    <VSheet class="d-flex justify-end ga-2 mt-4">
      <VBtn
        variant="text"
        :text="$t('Cancel')"
        @click="$emit('cancel')"
      />
      <VBtn
        type="submit"
        color="primary"
        prepend-icon="mdi-content-save"
        :loading="saving"
        :disabled="!form.entity_id"
        :text="$t('Save')"
      />
    </VSheet>
  </VForm>
</template>
