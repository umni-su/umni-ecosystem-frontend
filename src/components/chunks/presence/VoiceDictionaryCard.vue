<script>
import {createErrorNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'VoiceDictionaryCard',
  emits: ['reset'],
  data() {
    return {
      drafts: {}
    }
  },
  computed: {
    intents() {
      return this.$store.getters['presence/getVoiceIntents'] || []
    }
  },
  methods: {
    errorText(e, fallback) {
      const detail = e?.response?.data?.detail
      return typeof detail === 'string' ? detail : fallback
    },
    notifyError(e, fallback) {
      this.$store.commit('addNotification', createErrorNotification(
        this.errorText(e, fallback)
      ))
    },
    draftValue(intent) {
      return (this.drafts[intent.id] || '').trim()
    },
    async toggleIntent(intent, enabled) {
      try {
        await this.$store.dispatch('presence/updateVoiceIntent', {
          intentId: intent.id,
          enabled
        })
      } catch (e) {
        this.notifyError(e, this.$t('Failed to update voice intent'))
      }
    },
    async addPhrase(intent) {
      const phrase = this.draftValue(intent)
      if (!phrase) return
      try {
        await this.$store.dispatch('presence/createVoicePhrase', {
          intentId: intent.id,
          phrase
        })
        this.drafts[intent.id] = ''
      } catch (e) {
        this.notifyError(e, this.$t('Failed to add voice phrase'))
      }
    },
    async togglePhrase(phrase) {
      try {
        await this.$store.dispatch('presence/updateVoicePhrase', {
          phraseId: phrase.id,
          phrase: phrase.phrase,
          enabled: !phrase.enabled
        })
      } catch (e) {
        this.notifyError(e, this.$t('Failed to update voice phrase'))
      }
    },
    async removePhrase(phrase) {
      try {
        await this.$store.dispatch('presence/deleteVoicePhrase', phrase.id)
      } catch (e) {
        this.notifyError(e, this.$t('Failed to delete voice phrase'))
      }
    }
  }
}
</script>

<template>
  <VCard class="mb-4">
    <template #title>
      <div class="d-flex align-center ga-2">
        <VIcon icon="mdi-book-open-page-variant-outline"/>
        {{ $t('Voice command dictionary') }}
      </div>
    </template>
    <template #append>
      <VBtn
        variant="tonal"
        size="small"
        prepend-icon="mdi-restore"
        :text="$t('Reset dictionary')"
        @click="$emit('reset')"
      />
    </template>
    <VCardText>
      <div class="text-body-2 text-medium-emphasis mb-4">
        {{ $t('Voice dictionary subtitle') }}
      </div>
      <VAlert
        v-if="!intents.length"
        variant="tonal"
        color="grey"
        :text="$t('Dictionary is empty')"
      />
      <div
        v-for="intent in intents"
        :key="intent.id"
        class="mb-4 pa-3 rounded border"
      >
        <div class="d-flex flex-wrap align-center ga-2">
          <div class="text-subtitle-2 font-weight-medium">
            {{ intent.title }}
          </div>
          <VChip
            size="small"
            variant="text"
          >
            {{ intent.code }}
          </VChip>
          <VChip
            size="small"
            variant="tonal"
            color="secondary"
          >
            {{ $t('Priority') }}: {{ intent.priority }}
          </VChip>
          <VSpacer/>
          <VSwitch
            :model-value="intent.enabled"
            color="primary"
            density="compact"
            hide-details
            :label="intent.enabled ? $t('Enabled') : $t('Disabled')"
            @update:model-value="toggleIntent(intent, $event)"
          />
        </div>
        <div
          v-if="intent.description"
          class="text-caption text-medium-emphasis mt-1 mb-2"
        >
          {{ intent.description }}
        </div>
        <div class="d-flex flex-wrap ga-1 mb-2 mt-2">
          <VChip
            v-for="phrase in intent.phrases"
            :key="phrase.id"
            size="small"
            closable
            :color="phrase.enabled ? 'primary' : 'default'"
            :variant="phrase.enabled ? 'tonal' : 'outlined'"
            :title="phrase.enabled ? $t('Enabled') : $t('Disabled')"
            @click="togglePhrase(phrase)"
            @click:close="removePhrase(phrase)"
          >
            {{ phrase.phrase }}
          </VChip>
        </div>
        <div class="d-flex align-center ga-2 mt-2">
          <VTextField
            :model-value="drafts[intent.id] || ''"
            density="compact"
            hide-details
            :label="$t('Add phrase')"
            @update:model-value="drafts[intent.id] = $event"
            @keyup.enter="addPhrase(intent)"
          />
          <VBtn
            size="small"
            variant="tonal"
            color="primary"
            icon="mdi-plus"
            :disabled="!draftValue(intent)"
            @click="addPhrase(intent)"
          />
        </div>
      </div>
    </VCardText>
  </VCard>
</template>
