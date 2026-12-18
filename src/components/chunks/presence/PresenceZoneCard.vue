<script>
import ConfirmationDialog from '../ConfirmationDialog.vue'
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'PresenceZoneCard',
  components: {
    ConfirmationDialog
  },
  props: {
    zone: {
      type: Object,
      required: true
    }
  },
  emits: [
    'edit-zone',
    'delete-zone',
    'add-binding',
    'edit-binding',
    'delete-binding',
    'add-rule',
    'edit-rule',
    'delete-rule',
    'toggle-rule'
  ],
  data() {
    return {
      aliasDraft: '',
      addAliasLoading: false,
      addAliasError: '',
      editingAliasId: null,
      editAliasDraft: '',
      editAliasError: '',
      editAliasLoading: false
    }
  },
  computed: {
    activeBindings() {
      return (this.zone.bindings || []).filter(item => item.active).length
    },
    activeRules() {
      return (this.zone.rules || []).filter(item => item.enabled).length
    }
  },
  methods: {
    modeLabel(mode) {
      return {
        observe: this.$t('Presence mode observe'),
        assist: this.$t('Presence mode assist'),
        quiet: this.$t('Presence mode quiet')
      }[mode] || mode
    },
    modeColor(mode) {
      return {observe: 'primary', assist: 'success', quiet: 'blue-grey'}[mode] || 'default'
    },
    entityIcon(type) {
      return {
        camera: 'mdi-cctv',
        camera_area: 'mdi-texture-box',
        sensor: 'mdi-access-point',
        device: 'mdi-chip'
      }[type] || 'mdi-puzzle-outline'
    },
    bindingIcon(binding) {
      return this.entityIcon(binding.entity_type)
    },
    roleLabel(role) {
      return {
        eye: this.$t('Presence role eye'),
        zone: this.$t('Presence role zone'),
        presence: this.$t('Presence role presence'),
        door: this.$t('Presence role door'),
        environment: this.$t('Presence role environment'),
        actuator: this.$t('Presence role actuator'),
        indicator: this.$t('Presence role indicator'),
        controller: this.$t('Presence role controller')
      }[role] || role
    },
    triggerLabel(trigger) {
      return {
        person_in_zone: this.$t('Presence trigger person in zone'),
        door_left_open: this.$t('Presence trigger door left open'),
        sensor_threshold: this.$t('Presence trigger sensor threshold'),
        schedule: this.$t('Presence trigger schedule'),
        voice_intent: this.$t('Presence trigger voice intent')
      }[trigger] || trigger
    },
    actionLabel(action) {
      return {
        notify: this.$t('Presence action notify'),
        voice: this.$t('Presence action voice'),
        impulse: this.$t('Presence action impulse'),
        light: this.$t('Presence action light'),
        mode: this.$t('Presence action mode')
      }[action.type] || action.type
    },
    ruleSummary(rule) {
      return (rule.actions || []).map(action => {
        const text = action.settings?.text
        return text ? `${this.actionLabel(action)}: ${text}` : this.actionLabel(action)
      }).join(' · ')
    },
    onlineText(online) {
      if (online === true) return this.$t('Online')
      if (online === false) return this.$t('Offline')
      return this.$t('No data')
    },
    onlineColor(online) {
      if (online === true) return 'success'
      if (online === false) return 'warning'
      return 'default'
    },
    errorText(e, fallback) {
      const detail = e?.response?.data?.detail
      if (typeof detail === 'string') return detail
      if (Array.isArray(detail)) {
        return detail.map(item => item?.msg || String(item)).join('; ')
      }
      return fallback
    },
    async addAlias() {
      const alias = this.aliasDraft.trim()
      if (!alias || this.addAliasLoading) return
      this.addAliasLoading = true
      this.addAliasError = ''
      try {
        await this.$store.dispatch('presence/addZoneAlias', {
          zoneId: this.zone.id,
          alias
        })
        this.aliasDraft = ''
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Presence alias saved')
        ))
      } catch (e) {
        this.addAliasError = this.errorText(e, this.$t('Failed to save presence alias'))
        this.$store.commit('addNotification', createErrorNotification(this.addAliasError))
      } finally {
        this.addAliasLoading = false
      }
    },
    startEditAlias(alias) {
      this.editingAliasId = alias.id
      this.editAliasDraft = alias.alias || ''
      this.editAliasError = ''
    },
    cancelEditAlias() {
      this.editingAliasId = null
      this.editAliasDraft = ''
      this.editAliasError = ''
    },
    async saveEditAlias(alias) {
      const text = this.editAliasDraft.trim()
      if (!text || this.editAliasLoading) return
      this.editAliasLoading = true
      this.editAliasError = ''
      try {
        await this.$store.dispatch('presence/updateZoneAlias', {
          zoneId: this.zone.id,
          aliasId: alias.id,
          alias: text
        })
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Presence alias saved')
        ))
        this.cancelEditAlias()
      } catch (e) {
        this.editAliasError = this.errorText(e, this.$t('Failed to save presence alias'))
        this.$store.commit('addNotification', createErrorNotification(this.editAliasError))
      } finally {
        this.editAliasLoading = false
      }
    },
    async deleteAlias(alias) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete alias'),
        message: this.$t('Presence zone alias will be removed'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) return
      try {
        await this.$store.dispatch('presence/deleteZoneAlias', {
          zoneId: this.zone.id,
          aliasId: alias.id
        })
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Presence alias deleted')
        ))
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to delete presence alias'))
        ))
      }
    }
  }
}
</script>

<template>
  <VCard
    class="fill-height"
    variant="flat"
    border
  >
    <template #title>
      <div class="d-flex align-center ga-2">
        <VIcon
          icon="mdi-home-heart"
          color="primary"
        />
        <span class="text-truncate">{{ zone.name }}</span>
      </div>
    </template>
    <template #subtitle>
      <div class="d-flex flex-wrap ga-2 mt-1">
        <VChip
          size="small"
          variant="tonal"
          :color="modeColor(zone.mode)"
        >
          {{ modeLabel(zone.mode) }}
        </VChip>
        <VChip
          v-if="!zone.active"
          size="small"
          variant="tonal"
          color="warning"
        >
          {{ $t('Disabled') }}
        </VChip>
        <VChip
          size="small"
          variant="text"
          prepend-icon="mdi-puzzle-outline"
        >
          {{ activeBindings }} / {{ zone.bindings?.length || 0 }}
        </VChip>
        <VChip
          size="small"
          variant="text"
          prepend-icon="mdi-lightning-bolt-outline"
        >
          {{ activeRules }} / {{ zone.rules?.length || 0 }}
        </VChip>
      </div>
    </template>
    <template #append>
      <VBtn
        icon="mdi-pencil-outline"
        variant="text"
        size="small"
        density="comfortable"
        :title="$t('Edit')"
        @click="$emit('edit-zone', zone)"
      />
      <VBtn
        icon="mdi-trash-can-outline"
        variant="text"
        color="error"
        size="small"
        density="comfortable"
        :title="$t('Delete')"
        @click="$emit('delete-zone', zone)"
      />
    </template>

    <VCardText class="pt-1">
      <div
        v-if="zone.description"
        class="text-body-2 text-medium-emphasis mb-3"
      >
        {{ zone.description }}
      </div>

      <div class="text-subtitle-2 mb-1">
        {{ $t('Presence zone aliases') }}
      </div>
      <div class="text-caption text-medium-emphasis mb-2">
        {{ $t('Presence alias usage hint') }}
      </div>
      <div class="d-flex align-center ga-2 mb-2">
        <VTextField
          v-model="aliasDraft"
          density="compact"
          hide-details
          :label="$t('Presence alias')"
          :placeholder="$t('Presence alias hint')"
          prepend-inner-icon="mdi-tag-plus-outline"
          @keyup.enter="addAlias"
        />
        <VBtn
          color="primary"
          variant="tonal"
          prepend-icon="mdi-plus"
          :loading="addAliasLoading"
          :disabled="!aliasDraft.trim() || addAliasLoading"
          :text="$t('Add alias')"
          @click="addAlias"
        />
      </div>
      <VAlert
        v-if="addAliasError"
        class="mb-2"
        variant="tonal"
        density="compact"
        color="error"
        closable
        :text="addAliasError"
        @click:close="addAliasError = ''"
      />
      <div
        v-if="zone.aliases?.length"
        class="mb-3"
      >
        <div
          v-for="alias in zone.aliases"
          :key="alias.id"
          class="d-flex align-center ga-2 mb-1"
        >
          <template v-if="editingAliasId === alias.id">
            <VTextField
              v-model="editAliasDraft"
              density="compact"
              hide-details
              :label="$t('Presence alias')"
              @keyup.enter="saveEditAlias(alias)"
            />
            <VBtn
              icon="mdi-check"
              color="primary"
              variant="tonal"
              size="small"
              :loading="editAliasLoading"
              :disabled="!editAliasDraft.trim()"
              @click="saveEditAlias(alias)"
            />
            <VBtn
              icon="mdi-close"
              variant="text"
              size="small"
              @click="cancelEditAlias"
            />
          </template>
          <template v-else>
            <VChip
              size="small"
              variant="tonal"
              color="secondary"
            >
              {{ alias.alias }}
            </VChip>
            <VSpacer/>
            <VBtn
              icon="mdi-pencil-outline"
              variant="text"
              size="x-small"
              density="compact"
              :title="$t('Edit')"
              @click="startEditAlias(alias)"
            />
            <VBtn
              icon="mdi-close"
              variant="text"
              size="x-small"
              density="compact"
              color="error"
              :title="$t('Delete')"
              @click="deleteAlias(alias)"
            />
          </template>
        </div>
        <VAlert
          v-if="editAliasError"
          class="mt-2"
          variant="tonal"
          density="compact"
          color="error"
          closable
          :text="editAliasError"
          @click:close="editAliasError = ''"
        />
      </div>
      <VAlert
        v-else
        variant="tonal"
        density="compact"
        color="grey"
        class="mb-3"
        :text="$t('No aliases yet')"
      />

      <div class="d-flex align-center justify-space-between mb-1">
        <div class="text-subtitle-2">
          {{ $t('Presence composition') }}
        </div>
        <VBtn
          size="small"
          variant="tonal"
          prepend-icon="mdi-plus"
          :text="$t('Add component')"
          @click="$emit('add-binding', zone)"
        />
      </div>
      <VList
        v-if="zone.bindings?.length"
        density="compact"
        class="mb-3 pa-0"
      >
        <VListItem
          v-for="binding in zone.bindings"
          :key="binding.id"
          class="px-2 rounded"
          border
        >
          <template #prepend>
            <VIcon
              :icon="bindingIcon(binding)"
              size="small"
              :color="binding.active ? 'primary' : 'disabled'"
            />
          </template>
          <VListItemTitle class="text-body-2">
            {{ binding.entity_name }}
          </VListItemTitle>
          <VListItemSubtitle class="text-caption">
            {{ roleLabel(binding.role) }}
            <span v-if="binding.entity_value !== null && binding.entity_value !== undefined">
              · {{ binding.entity_value }}
            </span>
          </VListItemSubtitle>
          <template #append>
            <VChip
              size="x-small"
              variant="tonal"
              :color="onlineColor(binding.entity_online)"
              class="mr-1"
            >
              {{ onlineText(binding.entity_online) }}
            </VChip>
            <VBtn
              icon="mdi-pencil-outline"
              variant="text"
              size="x-small"
              density="compact"
              @click="$emit('edit-binding', {zone, binding})"
            />
            <VBtn
              icon="mdi-close"
              variant="text"
              size="x-small"
              density="compact"
              color="error"
              @click="$emit('delete-binding', {zone, binding})"
            />
          </template>
        </VListItem>
      </VList>
      <VAlert
        v-else
        variant="tonal"
        density="compact"
        color="grey"
        class="mb-3"
        :text="$t('No components yet')"
      />

      <div class="d-flex align-center justify-space-between mb-1">
        <div class="text-subtitle-2">
          {{ $t('Presence rules') }}
        </div>
        <VBtn
          size="small"
          variant="tonal"
          prepend-icon="mdi-plus"
          :text="$t('Add rule')"
          @click="$emit('add-rule', zone)"
        />
      </div>
      <VList
        v-if="zone.rules?.length"
        density="compact"
        class="pa-0"
      >
        <VListItem
          v-for="rule in zone.rules"
          :key="rule.id"
          class="px-2 rounded"
          border
        >
          <template #prepend>
            <VSwitch
              :model-value="rule.enabled"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="$emit('toggle-rule', {zone, rule, enabled: $event})"
            />
          </template>
          <VListItemTitle class="text-body-2">
            {{ rule.name }}
          </VListItemTitle>
          <VListItemSubtitle class="text-caption">
            {{ triggerLabel(rule.trigger) }} → {{ ruleSummary(rule) }}
          </VListItemSubtitle>
          <template #append>
            <VBtn
              icon="mdi-pencil-outline"
              variant="text"
              size="x-small"
              density="compact"
              @click="$emit('edit-rule', {zone, rule})"
            />
            <VBtn
              icon="mdi-close"
              variant="text"
              size="x-small"
              density="compact"
              color="error"
              @click="$emit('delete-rule', {zone, rule})"
            />
          </template>
        </VListItem>
      </VList>
      <VAlert
        v-else
        variant="tonal"
        density="compact"
        color="grey"
        :text="$t('No rules yet')"
      />
    </VCardText>
  </VCard>
  <ConfirmationDialog ref="conf"/>
</template>
