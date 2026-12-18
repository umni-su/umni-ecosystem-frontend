<script>
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'PresenceZoneForm',
  props: {
    zone: {
      type: Object,
      default: null
    },
    locations: {
      type: Array,
      default: () => []
    }
  },
  emits: ['saved', 'cancel'],
  data() {
    return {
      saving: false,
      form: {
        name: '',
        description: '',
        location_id: null,
        mode: 'observe',
        active: true,
        options: {}
      }
    }
  },
  computed: {
    isEdit() {
      return !!this.zone?.id
    },
    modes() {
      return [
        {value: 'observe', title: this.$t('Presence mode observe')},
        {value: 'assist', title: this.$t('Presence mode assist')},
        {value: 'quiet', title: this.$t('Presence mode quiet')}
      ]
    }
  },
  created() {
    if (this.zone) {
      this.form = {
        name: this.zone.name || '',
        description: this.zone.description || '',
        location_id: this.zone.location_id || null,
        mode: this.zone.mode || 'observe',
        active: this.zone.active !== false,
        options: this.zone.options || {}
      }
    }
  },
  methods: {
    async save() {
      if (!this.form.name.trim() || this.saving) {
        return
      }
      this.saving = true
      const payload = {
        name: this.form.name.trim(),
        description: this.form.description?.trim() || null,
        location_id: this.form.location_id || null,
        mode: this.form.mode,
        active: this.form.active,
        options: this.form.options || {}
      }
      try {
        if (this.isEdit) {
          await this.$store.dispatch('presence/updateZone', {id: this.zone.id, ...payload})
        } else {
          await this.$store.dispatch('presence/createZone', payload)
        }
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Presence zone saved')))
        this.$emit('saved')
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to save presence zone'))
        ))
      } finally {
        this.saving = false
      }
    },
    errorText(e, fallback) {
      const detail = e?.response?.data?.detail
      return typeof detail === 'string' ? detail : fallback
    }
  }
}
</script>

<template>
  <VForm @submit.prevent="save">
    <VTextField
      v-model="form.name"
      :label="$t('Name')"
      prepend-inner-icon="mdi-tag-outline"
      autofocus
    />
    <VTextarea
      v-model="form.description"
      class="mt-3"
      rows="2"
      :label="$t('Description')"
    />
    <VSelect
      v-model="form.location_id"
      class="mt-3"
      clearable
      :label="$t('Location')"
      :items="locations"
      item-value="id"
      item-title="name"
      prepend-inner-icon="mdi-map-marker-outline"
    />
    <VSelect
      v-model="form.mode"
      class="mt-3"
      :label="$t('Presence mode')"
      :items="modes"
      item-value="value"
      item-title="title"
      prepend-inner-icon="mdi-shield-sun-outline"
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
        :disabled="!form.name.trim()"
        :text="$t('Save')"
      />
    </VSheet>
  </VForm>
</template>
