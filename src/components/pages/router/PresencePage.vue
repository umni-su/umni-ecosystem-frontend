<script>
import PresenceZoneCard from '../../chunks/presence/PresenceZoneCard.vue'
import PresenceZoneForm from '../../chunks/presence/PresenceZoneForm.vue'
import PresenceBindingForm from '../../chunks/presence/PresenceBindingForm.vue'
import PresenceRuleForm from '../../chunks/presence/PresenceRuleForm.vue'
import ConfirmationDialog from '../../chunks/ConfirmationDialog.vue'
import ModalDialog from '../../chunks/ModalDialog.vue'
import {
  createErrorNotification,
  createWarningNotification
} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'PresencePage',
  components: {
    ConfirmationDialog,
    ModalDialog,
    PresenceZoneCard,
    PresenceZoneForm,
    PresenceBindingForm,
    PresenceRuleForm
  },
  data() {
    return {
      zoneDialog: false,
      zoneModel: null,
      helpPanels: [0],
      bindingDialog: false,
      bindingZoneId: null,
      bindingModel: null,
      ruleDialog: false,
      ruleZoneId: null,
      ruleModel: null,
      voiceText: '',
      voiceResult: null,
      voiceLoading: false
    }
  },
  computed: {
    zones() {
      return this.$store.getters['presence/getZones']
    },
    cameras() {
      return this.$store.getters['getCameras'] || []
    },
    devices() {
      return this.$store.getters['devices/getDevices'] || []
    },
    locations() {
      return this.$store.getters['locations/getLocations'] || []
    },
    voiceStatus() {
      return this.$store.getters['presence/getVoiceStatus']
    }
  },
  async created() {
    this.$store.commit('setTitle', this.$t('Presence'))
    await Promise.allSettled([
      this.$store.dispatch('presence/getZones'),
      this.$store.dispatch('getCameras'),
      this.$store.dispatch('devices/getDevices'),
      this.$store.dispatch('locations/getLocations'),
      this.$store.dispatch('presence/getVoiceStatus')
    ])
  },
  methods: {
    async reload() {
      await Promise.allSettled([
        this.$store.dispatch('presence/getZones'),
        this.$store.dispatch('getCameras'),
        this.$store.dispatch('devices/getDevices')
      ])
    },
    openCreateZone() {
      this.zoneModel = null
      this.zoneDialog = true
    },
    openEditZone(zone) {
      this.zoneModel = {...zone}
      this.zoneDialog = true
    },
    onZoneSaved() {
      this.zoneDialog = false
      this.zoneModel = null
    },
    openAddBinding(zone) {
      this.bindingZoneId = zone.id
      this.bindingModel = null
      this.bindingDialog = true
    },
    openEditBinding({zone, binding}) {
      this.bindingZoneId = zone.id
      this.bindingModel = {...binding}
      this.bindingDialog = true
    },
    onBindingSaved() {
      this.bindingDialog = false
      this.bindingModel = null
      this.bindingZoneId = null
    },
    openAddRule(zone) {
      this.ruleZoneId = zone.id
      this.ruleModel = null
      this.ruleDialog = true
    },
    openEditRule({zone, rule}) {
      this.ruleZoneId = zone.id
      this.ruleModel = {...rule}
      this.ruleDialog = true
    },
    onRuleSaved() {
      this.ruleDialog = false
      this.ruleModel = null
      this.ruleZoneId = null
    },
    errorText(e, fallback) {
      const detail = e?.response?.data?.detail
      return typeof detail === 'string' ? detail : fallback
    },
    async confirm(opts) {
      return await this.$refs.conf.show(opts)
    },
    async deleteZone(zone) {
      const ok = await this.confirm({
        title: this.$t('Delete presence zone'),
        message: this.$t('Presence zone and its components/rules will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) return
      try {
        await this.$store.dispatch('presence/deleteZone', zone.id)
        this.$store.commit('addNotification', createWarningNotification(this.$t('Deleted')))
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to delete presence zone'))
        ))
      }
    },
    async deleteBinding({zone, binding}) {
      const ok = await this.confirm({
        title: this.$t('Remove component'),
        message: this.$t('Remove component from presence zone'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-link-off'
      })
      if (!ok) return
      try {
        await this.$store.dispatch('presence/deleteBinding', {
          zoneId: zone.id,
          bindingId: binding.id
        })
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to remove component'))
        ))
      }
    },
    async deleteRule({zone, rule}) {
      const ok = await this.confirm({
        title: this.$t('Delete rule'),
        message: this.$t('Delete presence rule'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) return
      try {
        await this.$store.dispatch('presence/deleteRule', {
          zoneId: zone.id,
          ruleId: rule.id
        })
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to delete presence rule'))
        ))
      }
    },
    async toggleRule({zone, rule, enabled}) {
      try {
        await this.$store.dispatch('presence/updateRule', {
          zoneId: zone.id,
          ruleId: rule.id,
          data: {
            name: rule.name,
            trigger: rule.trigger,
            conditions: rule.conditions || {},
            actions: (rule.actions || []).map(action => ({
              type: action.type,
              settings: action.settings || {}
            })),
            enabled
          }
        })
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to update presence rule'))
        ))
      }
    },
    async askVoice() {
      const text = this.voiceText.trim()
      if (!text || this.voiceLoading) return
      this.voiceLoading = true
      try {
        this.voiceResult = await this.$store.dispatch('presence/voiceCommand', {text})
        this.voiceText = ''
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Voice command failed'))
        ))
      } finally {
        this.voiceLoading = false
      }
    }
  }
}
</script>

<template>
  <VSheet color="transparent">
    <VCard
      class="mb-4"
      variant="tonal"
      color="primary"
    >
      <VCardText class="d-flex flex-wrap align-center ga-3">
        <VIcon
          icon="mdi-home-heart"
          size="36"
        />
        <div class="flex-grow-1">
          <div class="text-subtitle-1 font-weight-medium">
            {{ $t('Presence intro title') }}
          </div>
          <div class="text-body-2 text-medium-emphasis">
            {{ $t('Presence intro text') }}
          </div>
        </div>
        <VBtn
          variant="tonal"
          prepend-icon="mdi-refresh"
          :text="$t('Refresh')"
          @click="reload"
        />
        <VBtn
          variant="tonal"
          prepend-icon="mdi-book-open-page-variant-outline"
          :text="$t('Voice command dictionary')"
          :to="{name: 'presence-dictionary'}"
        />
        <VBtn
          color="primary"
          prepend-icon="mdi-plus"
          :text="$t('Add zone')"
          @click="openCreateZone"
        />
      </VCardText>
    </VCard>

    <VCard class="mb-4">
      <VExpansionPanels
        v-model="helpPanels"
      >
        <VExpansionPanel>
          <VExpansionPanelTitle>
            <div class="d-flex align-center ga-2">
              <VIcon icon="mdi-help-circle-outline"/>
              {{ $t('Presence quick start') }}
            </div>
          </VExpansionPanelTitle>
          <VExpansionPanelText>
            <ol class="pl-5 text-body-2">
              <li class="mb-2">{{ $t('Presence quick start step 1') }}</li>
              <li class="mb-2">{{ $t('Presence quick start step 2') }}</li>
              <li class="mb-2">{{ $t('Presence quick start step 3') }}</li>
              <li class="mb-2">{{ $t('Presence quick start step 4') }}</li>
              <li class="mb-2">{{ $t('Presence quick start step 5') }}</li>
            </ol>
          </VExpansionPanelText>
        </VExpansionPanel>
      </VExpansionPanels>
    </VCard>

    <VCard class="mb-4">
      <template #title>
        <div class="d-flex align-center ga-2">
          <VIcon icon="mdi-microphone-outline"/>
          {{ $t('Presence voice test') }}
        </div>
      </template>
      <template #subtitle>
        {{ voiceStatus?.stt?.available
          ? $t('Presence voice audio ready')
          : $t('Presence voice text only hint') }}
      </template>
      <VCardText>
        <div class="d-flex flex-wrap ga-2">
          <VTextField
            v-model="voiceText"
            class="flex-grow-1"
            density="comfortable"
            hide-details
            :label="$t('Presence voice request')"
            :placeholder="$t('Presence voice placeholder')"
            prepend-inner-icon="mdi-message-text-outline"
            @keyup.enter="askVoice"
          />
          <VBtn
            color="primary"
            prepend-icon="mdi-send"
            :loading="voiceLoading"
            :disabled="!voiceText.trim()"
            :text="$t('Ask')"
            @click="askVoice"
          />
        </div>
        <VAlert
          v-if="voiceResult"
          class="mt-3"
          variant="tonal"
          :color="voiceResult.executed ? 'success' : 'info'"
        >
          <div class="font-weight-medium">
            {{ voiceResult.reply }}
          </div>
          <div class="text-caption mt-1">
            {{ $t('Intent') }}: {{ voiceResult.intent }}
            · {{ $t('Confidence') }}: {{ Math.round((voiceResult.confidence || 0) * 100) }}%
            <span v-if="voiceResult.executed"> · {{ $t('Executed') }}</span>
          </div>
        </VAlert>
      </VCardText>
    </VCard>

    <VRow v-if="zones.length">
      <VCol
        v-for="zone in zones"
        :key="zone.id"
        cols="12"
        lg="6"
      >
        <PresenceZoneCard
          :zone="zone"
          @edit-zone="openEditZone"
          @delete-zone="deleteZone"
          @add-binding="openAddBinding"
          @edit-binding="openEditBinding"
          @delete-binding="deleteBinding"
          @add-rule="openAddRule"
          @edit-rule="openEditRule"
          @delete-rule="deleteRule"
          @toggle-rule="toggleRule"
        />
      </VCol>
    </VRow>
    <VEmptyState
      v-else
      class="py-10"
    >
      <template #media>
        <VIcon
          icon="mdi-home-heart"
          size="120"
        />
      </template>
      <template #title>
        {{ $t('No presence zones yet') }}
      </template>
      <template #text>
        {{ $t('Create a zone, bind cameras and sensors, and add gentle assistance rules.') }}
      </template>
      <template #actions>
        <VBtn
          color="primary"
          prepend-icon="mdi-plus"
          :text="$t('Add zone')"
          @click="openCreateZone"
        />
      </template>
    </VEmptyState>

    <ModalDialog
      v-model="zoneDialog"
      :title="zoneModel?.id ? $t('Edit presence zone') : $t('Add presence zone')"
    >
      <PresenceZoneForm
        v-if="zoneDialog"
        :zone="zoneModel"
        :locations="locations"
        @saved="onZoneSaved"
        @cancel="zoneDialog = false"
      />
    </ModalDialog>

    <ModalDialog
      v-model="bindingDialog"
      :title="bindingModel?.id ? $t('Edit presence component') : $t('Add presence component')"
    >
      <PresenceBindingForm
        v-if="bindingDialog && bindingZoneId"
        :zone-id="bindingZoneId"
        :binding="bindingModel"
        :cameras="cameras"
        :devices="devices"
        @saved="onBindingSaved"
        @cancel="bindingDialog = false"
      />
    </ModalDialog>

    <ModalDialog
      v-model="ruleDialog"
      :title="ruleModel?.id ? $t('Edit presence rule') : $t('Add presence rule')"
    >
      <PresenceRuleForm
        v-if="ruleDialog && ruleZoneId"
        :zone-id="ruleZoneId"
        :rule="ruleModel"
        @saved="onRuleSaved"
        @cancel="ruleDialog = false"
      />
    </ModalDialog>

    <ConfirmationDialog ref="conf"/>
  </VSheet>
</template>
