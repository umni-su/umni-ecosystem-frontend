<script>
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'PresenceAliasForm',
  props: {
    zoneId: {
      type: Number,
      required: true
    },
    alias: {
      type: Object,
      default: null
    }
  },
  emits: ['saved', 'cancel'],
  data() {
    return {
      saving: false,
      form: {
        alias: ''
      }
    }
  },
  computed: {
    isEdit() {
      return !!this.alias?.id
    }
  },
  created() {
    if (this.alias) {
      this.form.alias = this.alias.alias || ''
    }
  },
  methods: {
    async save() {
      const alias = this.form.alias.trim()
      if (!alias || this.saving) {
        return
      }
      this.saving = true
      try {
        if (this.isEdit) {
          await this.$store.dispatch('presence/updateZoneAlias', {
            zoneId: this.zoneId,
            aliasId: this.alias.id,
            alias
          })
        } else {
          await this.$store.dispatch('presence/addZoneAlias', {
            zoneId: this.zoneId,
            alias
          })
        }
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Presence alias saved')
        ))
        this.$emit('saved')
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to save presence alias'))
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
      v-model="form.alias"
      :label="$t('Presence alias')"
      :placeholder="$t('Presence alias hint')"
      prepend-inner-icon="mdi-tag-multiple-outline"
      autofocus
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
        :disabled="!form.alias.trim()"
        :text="$t('Save')"
      />
    </VSheet>
  </VForm>
</template>
