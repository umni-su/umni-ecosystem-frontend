<script>
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'PresenceRuleForm',
  props: {
    zoneId: {
      type: Number,
      required: true
    },
    rule: {
      type: Object,
      default: null
    }
  },
  emits: ['saved', 'cancel'],
  data() {
    return {
      saving: false,
      form: {
        name: '',
        trigger: 'person_in_zone',
        actionType: 'notify',
        text: '',
        enabled: true
      }
    }
  },
  computed: {
    isEdit() {
      return !!this.rule?.id
    },
    triggers() {
      return [
        {value: 'person_in_zone', title: this.$t('Presence trigger person in zone')},
        {value: 'door_left_open', title: this.$t('Presence trigger door left open')},
        {value: 'sensor_threshold', title: this.$t('Presence trigger sensor threshold')},
        {value: 'schedule', title: this.$t('Presence trigger schedule')},
        {value: 'voice_intent', title: this.$t('Presence trigger voice intent')}
      ]
    },
    actionTypes() {
      return [
        {value: 'notify', title: this.$t('Presence action notify')},
        {value: 'voice', title: this.$t('Presence action voice')},
        {value: 'impulse', title: this.$t('Presence action impulse')},
        {value: 'light', title: this.$t('Presence action light')}
      ]
    }
  },
  created() {
    if (this.rule) {
      const action = this.rule.actions?.[0] || {}
      this.form = {
        name: this.rule.name || '',
        trigger: this.rule.trigger || 'person_in_zone',
        actionType: action.type || 'notify',
        text: action.settings?.text || '',
        enabled: this.rule.enabled !== false
      }
    }
  },
  methods: {
    async save() {
      if (!this.form.name.trim() || this.saving) {
        return
      }
      this.saving = true
      const existingActions = this.rule?.actions || []
      const firstAction = existingActions[0] || {}
      const settings = {...(firstAction.settings || {})}
      if (this.form.text.trim()) {
        settings.text = this.form.text.trim()
      } else {
        delete settings.text
      }
      const actions = [
        {type: this.form.actionType, settings},
        ...existingActions.slice(1)
      ]
      const payload = {
        name: this.form.name.trim(),
        trigger: this.form.trigger,
        conditions: this.rule?.conditions || {},
        actions,
        enabled: this.form.enabled
      }
      try {
        if (this.isEdit) {
          await this.$store.dispatch('presence/updateRule', {
            zoneId: this.zoneId,
            ruleId: this.rule.id,
            data: payload
          })
        } else {
          await this.$store.dispatch('presence/addRule', {
            zoneId: this.zoneId,
            data: payload
          })
        }
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Presence rule saved')))
        this.$emit('saved')
      } catch (e) {
        const detail = e?.response?.data?.detail
        this.$store.commit('addNotification', createErrorNotification(
          typeof detail === 'string' ? detail : this.$t('Failed to save presence rule')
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
    <VTextField
      v-model="form.name"
      :label="$t('Name')"
      prepend-inner-icon="mdi-tag-outline"
      autofocus
    />
    <VSelect
      v-model="form.trigger"
      class="mt-3"
      :label="$t('Presence trigger')"
      :items="triggers"
      item-value="value"
      item-title="title"
      prepend-inner-icon="mdi-lightning-bolt-outline"
    />
    <VSelect
      v-model="form.actionType"
      class="mt-3"
      :label="$t('Presence action')"
      :items="actionTypes"
      item-value="value"
      item-title="title"
      prepend-inner-icon="mdi-play-circle-outline"
    />
    <VTextField
      v-model="form.text"
      class="mt-3"
      :label="$t('Presence action text')"
      :hint="$t('Presence action text hint')"
      persistent-hint
      prepend-inner-icon="mdi-message-text-outline"
    />
    <VSwitch
      v-model="form.enabled"
      class="mt-3"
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
