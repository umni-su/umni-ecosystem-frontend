<script>
import VoiceDictionaryCard from '../../chunks/presence/VoiceDictionaryCard.vue'
import VoiceIntentForm from '../../chunks/presence/VoiceIntentForm.vue'
import ConfirmationDialog from '../../chunks/ConfirmationDialog.vue'
import {
  createErrorNotification,
  createSuccessNotification
} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'PresenceDictionaryPage',
  components: {
    VoiceDictionaryCard,
    VoiceIntentForm,
    ConfirmationDialog
  },
  data() {
    return {
      loading: false,
      loadError: '',
      formOpen: false,
      formIntent: null
    }
  },
  computed: {
    intents() {
      return this.$store.getters['presence/getVoiceIntents'] || []
    },
    phrasesCount() {
      return this.intents.reduce((sum, intent) => sum + (intent.phrases?.length || 0), 0)
    }
  },
  async created() {
    this.$store.commit('setTitle', this.$t('Voice command dictionary'))
    this.$store.dispatch('devices/getDevices')
    await this.loadIntents()
  },
  methods: {
    async loadIntents() {
      this.loading = true
      this.loadError = ''
      try {
        await this.$store.dispatch('presence/getVoiceIntents')
      } catch (e) {
        this.loadError = this.errorText(e, this.$t('Failed to load voice dictionary'))
      } finally {
        this.loading = false
      }
    },
    errorText(e, fallback) {
      const detail = e?.response?.data?.detail
      if (typeof detail === 'string') return detail
      if (Array.isArray(detail)) {
        return detail.map(item => item?.msg || String(item)).join('; ')
      }
      return fallback
    },
    openForm(intent = null) {
      this.formIntent = intent
      this.formOpen = true
    },
    async resetDictionary() {
      const ok = await this.$refs.conf.show({
        title: this.$t('Reset voice dictionary'),
        message: this.$t('Built-in phrases will be restored. Custom phrases will be kept.'),
        okText: this.$t('Reset'),
        okIcon: 'mdi-restore'
      })
      if (!ok) return
      try {
        await this.$store.dispatch('presence/resetVoiceDictionary')
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Voice dictionary reset')
        ))
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          this.errorText(e, this.$t('Failed to reset voice dictionary'))
        ))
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
          icon="mdi-book-open-page-variant-outline"
          size="36"
        />
        <div class="flex-grow-1">
          <div class="text-subtitle-1 font-weight-medium">
            {{ $t('Voice command dictionary') }}
          </div>
          <div class="text-body-2 text-medium-emphasis">
            {{ $t('Voice dictionary page hint') }}
          </div>
        </div>
        <VBtn
          variant="tonal"
          prepend-icon="mdi-arrow-left"
          :text="$t('Back to presence')"
          :to="{name: 'presence'}"
        />
        <VBtn
          color="primary"
          variant="tonal"
          prepend-icon="mdi-plus"
          :text="$t('New voice command')"
          @click="openForm()"
        />
        <VBtn
          variant="tonal"
          prepend-icon="mdi-refresh"
          :loading="loading"
          :text="$t('Refresh')"
          @click="loadIntents"
        />
        <VBtn
          variant="tonal"
          color="error"
          prepend-icon="mdi-restore"
          :disabled="!intents.length"
          :text="$t('Reset dictionary')"
          @click="resetDictionary"
        />
      </VCardText>
    </VCard>

    <VAlert
      v-if="loadError"
      class="mb-4"
      variant="tonal"
      color="error"
      :text="loadError"
    />

    <VSheet
      v-if="intents.length"
      class="d-flex flex-wrap ga-2 mb-4"
    >
      <VChip
        size="small"
        variant="tonal"
        prepend-icon="mdi-format-list-bulleted"
      >
        {{ $t('Intents') }}: {{ intents.length }}
      </VChip>
      <VChip
        size="small"
        variant="tonal"
        prepend-icon="mdi-message-text-outline"
      >
        {{ $t('Phrases') }}: {{ phrasesCount }}
      </VChip>
    </VSheet>

    <VProgressLinear
      v-if="loading"
      indeterminate
      color="primary"
      class="mb-4"
    />

    <VoiceDictionaryCard
      v-if="!loading && intents.length"
      @edit="openForm"
    />

    <VEmptyState
      v-else-if="!loading && !loadError"
      class="py-10"
    >
      <template #media>
        <VIcon
          icon="mdi-book-open-page-variant-outline"
          size="120"
        />
      </template>
      <template #title>
        {{ $t('Dictionary is empty') }}
      </template>
      <template #text>
        {{ $t('Voice dictionary empty hint') }}
      </template>
      <template #actions>
        <VBtn
          color="primary"
          prepend-icon="mdi-restore"
          :text="$t('Reset dictionary')"
          @click="resetDictionary"
        />
      </template>
    </VEmptyState>

    <VoiceIntentForm
      v-model="formOpen"
      :intent="formIntent"
    />

    <ConfirmationDialog ref="conf"/>
  </VSheet>
</template>
