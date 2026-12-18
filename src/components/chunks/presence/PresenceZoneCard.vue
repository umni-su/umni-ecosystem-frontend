<script>
export default {
  name: 'PresenceZoneCard',
  props: {
    zone: {
      type: Object,
      required: true
    }
  },
  emits: [
    'edit-zone',
    'delete-zone',
    'add-alias',
    'edit-alias',
    'delete-alias',
    'add-binding',
    'edit-binding',
    'delete-binding',
    'add-rule',
    'edit-rule',
    'delete-rule',
    'toggle-rule'
  ],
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

      <div class="d-flex align-center justify-space-between mb-1">
        <div class="text-subtitle-2">
          {{ $t('Presence zone aliases') }}
        </div>
        <VBtn
          size="small"
          variant="tonal"
          prepend-icon="mdi-plus"
          :text="$t('Add alias')"
          @click="$emit('add-alias', zone)"
        />
      </div>
      <div
        v-if="zone.aliases?.length"
        class="d-flex flex-wrap ga-2 mb-3"
      >
        <div
          v-for="alias in zone.aliases"
          :key="alias.id"
          class="d-inline-flex align-center rounded border px-1"
        >
          <VChip
            size="small"
            variant="tonal"
            color="secondary"
          >
            {{ alias.alias }}
          </VChip>
          <VBtn
            icon="mdi-pencil-outline"
            variant="text"
            size="x-small"
            density="compact"
            @click="$emit('edit-alias', {zone, alias})"
          />
          <VBtn
            icon="mdi-close"
            variant="text"
            size="x-small"
            density="compact"
            color="error"
            @click="$emit('delete-alias', {zone, alias})"
          />
        </div>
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
</template>
