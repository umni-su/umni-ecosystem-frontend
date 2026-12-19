<script>
import ConfirmationDialog from '../ConfirmationDialog.vue'
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'
import {sensorItems, stepLabel} from '../../../js/helpers/voiceIntentSteps.js'

export default {
  name: 'VoiceDictionaryCard',
  components: {
    ConfirmationDialog
  },
  emits: ['edit'],
  data() {
    return {
      search: '',
      statusFilter: 'all',
      opened: [],
      drafts: {},
      addErrors: {},
      editDialog: false,
      editError: '',
      editSaving: false,
      editForm: {
        id: null,
        phrase: '',
        enabled: true
      }
    }
  },
  computed: {
    intents() {
      return this.$store.getters['presence/getVoiceIntents'] || []
    },
    processedIntents() {
      const needle = this.search.trim().toLowerCase().replace(/ё/g, 'е')
      return this.intents.map(intent => {
        const all = intent.phrases || []
        const phrases = all.filter(phrase => {
          if (this.statusFilter === 'enabled' && !phrase.enabled) return false
          if (this.statusFilter === 'disabled' && phrase.enabled) return false
          if (!needle) return true
          const text = (phrase.phrase || '').toLowerCase().replace(/ё/g, 'е')
          const normalized = (phrase.normalized || '').toLowerCase().replace(/ё/g, 'е')
          return text.includes(needle) || normalized.includes(needle)
        })
        return {
          ...intent,
          phrases,
          totalPhrases: all.length,
          enabledPhrases: all.filter(phrase => phrase.enabled).length
        }
      })
    },
    allOpened() {
      return this.intents.length > 0 && this.opened.length >= this.intents.length
    },
    hasFilter() {
      return !!this.search.trim() || this.statusFilter !== 'all'
    },
    statusFilters() {
      return [
        {value: 'all', title: this.$t('All phrases')},
        {value: 'enabled', title: this.$t('Enabled only')},
        {value: 'disabled', title: this.$t('Disabled only')}
      ]
    }
  },
  watch: {
    search() {
      this.expandMatches()
    },
    statusFilter() {
      this.expandMatches()
    }
  },
  methods: {
    errorText(e, fallback) {
      const detail = e?.response?.data?.detail
      if (typeof detail === 'string') return detail
      if (Array.isArray(detail)) {
        return detail.map(item => item?.msg || String(item)).join('; ')
      }
      return fallback
    },
    stepText(step) {
      const items = sensorItems(this.$store.getters['devices/getDevices'] || [])
      const sensor = items.find(item => item.value === step.sensor_id)
      return stepLabel(step, key => this.$t(key), sensor?.title)
    },
    async removeIntent(intent) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete voice command'),
        message: this.$t('Voice command will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can-outline'
      })
      if (!ok) return
      try {
        await this.$store.dispatch('presence/deleteVoiceIntent', intent.id)
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Voice command deleted')
        ))
      } catch (e) {
        this.notifyError(e, this.$t('Failed to delete voice command'))
      }
    },
    notifyError(e, fallback) {
      this.$store.commit('addNotification', createErrorNotification(
        this.errorText(e, fallback)
      ))
    },
    expandMatches() {
      if (!this.hasFilter) return
      this.opened = this.processedIntents
        .filter(intent => intent.phrases.length)
        .map(intent => intent.id)
    },
    toggleAllPanels() {
      this.opened = this.allOpened ? [] : this.intents.map(intent => intent.id)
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
      this.addErrors = {...this.addErrors, [intent.id]: ''}
      try {
        await this.$store.dispatch('presence/createVoicePhrase', {
          intentId: intent.id,
          phrase
        })
        this.drafts[intent.id] = ''
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Voice phrase added')
        ))
        if (!this.opened.includes(intent.id)) {
          this.opened = [...this.opened, intent.id]
        }
      } catch (e) {
        const detail = this.errorText(e, this.$t('Failed to add voice phrase'))
        this.addErrors = {...this.addErrors, [intent.id]: detail}
        this.notifyError(e, this.$t('Failed to add voice phrase'))
      }
    },
    async togglePhrase(phrase, enabled) {
      if (phrase.enabled === enabled) return
      try {
        await this.$store.dispatch('presence/updateVoicePhrase', {
          phraseId: phrase.id,
          phrase: phrase.phrase,
          enabled
        })
      } catch (e) {
        this.notifyError(e, this.$t('Failed to update voice phrase'))
      }
    },
    openEditPhrase(phrase) {
      this.editError = ''
      this.editForm = {
        id: phrase.id,
        phrase: phrase.phrase,
        enabled: phrase.enabled
      }
      this.editDialog = true
    },
    async saveEditPhrase() {
      const phrase = this.editForm.phrase.trim()
      if (!phrase || this.editSaving) return
      this.editSaving = true
      this.editError = ''
      try {
        await this.$store.dispatch('presence/updateVoicePhrase', {
          phraseId: this.editForm.id,
          phrase,
          enabled: this.editForm.enabled
        })
        this.$store.commit('addNotification', createSuccessNotification(
          this.$t('Voice phrase saved')
        ))
        this.editDialog = false
      } catch (e) {
        this.editError = this.errorText(e, this.$t('Failed to update voice phrase'))
      } finally {
        this.editSaving = false
      }
    },
    async removePhrase(phrase) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete phrase'),
        message: this.$t('Voice phrase will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can-outline'
      })
      if (!ok) return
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
    <VCardText>
      <div class="d-flex flex-wrap align-center ga-2 mb-4">
        <VTextField
          v-model="search"
          class="flex-grow-1"
          density="compact"
          hide-details
          clearable
          prepend-inner-icon="mdi-magnify"
          :label="$t('Search phrases')"
          style="min-width: 240px"
        />
        <VSelect
          v-model="statusFilter"
          density="compact"
          hide-details
          :items="statusFilters"
          item-value="value"
          item-title="title"
          :label="$t('Phrase status')"
          style="max-width: 220px"
        />
        <VBtn
          variant="tonal"
          prepend-icon="mdi-unfold-more-horizontal"
          :text="allOpened ? $t('Collapse all') : $t('Expand all')"
          @click="toggleAllPanels"
        />
      </div>

      <div class="text-caption text-medium-emphasis mb-3">
        {{ $t('Voice dictionary matching hint') }}
      </div>

      <VExpansionPanels
        v-model="opened"
        multiple
      >
        <VExpansionPanel
          v-for="intent in processedIntents"
          :key="intent.id"
          :value="intent.id"
        >
          <VExpansionPanelTitle>
            <div class="d-flex flex-wrap align-center ga-2">
              <span class="text-subtitle-2 font-weight-medium">
                {{ intent.title }}
              </span>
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
              <VChip
                size="small"
                variant="text"
              >
                {{ intent.phrases.length }} / {{ intent.totalPhrases }}
                · {{ $t('Enabled') }}: {{ intent.enabledPhrases }}
              </VChip>
              <VChip
                v-if="!intent.is_builtin"
                size="small"
                variant="tonal"
                color="primary"
              >
                {{ $t('Custom command') }}
              </VChip>
              <VChip
                v-if="!intent.enabled"
                size="small"
                variant="tonal"
                color="warning"
              >
                {{ $t('Disabled') }}
              </VChip>
            </div>
          </VExpansionPanelTitle>

          <VExpansionPanelText>
            <div class="d-flex flex-wrap align-center ga-2 mb-3">
              <div class="text-caption text-medium-emphasis flex-grow-1">
                {{ intent.description }}
              </div>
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
              v-if="intent.steps.length || !intent.is_builtin"
              class="d-flex flex-wrap align-center ga-2 mb-3"
            >
              <VChip
                v-for="(step, index) in intent.steps"
                :key="index"
                size="small"
                variant="outlined"
                prepend-icon="mdi-lightning-bolt-outline"
              >
                {{ stepText(step) }}
              </VChip>
              <VSpacer/>
              <template v-if="!intent.is_builtin">
                <VBtn
                  variant="tonal"
                  size="small"
                  prepend-icon="mdi-pencil-outline"
                  :text="$t('Edit')"
                  @click="$emit('edit', intent)"
                />
                <VBtn
                  variant="tonal"
                  size="small"
                  color="error"
                  prepend-icon="mdi-trash-can-outline"
                  :text="$t('Delete')"
                  @click="removeIntent(intent)"
                />
              </template>
            </div>

            <div class="d-flex flex-wrap align-center ga-2 mb-3">
              <VTextField
                :model-value="drafts[intent.id] || ''"
                class="flex-grow-1"
                density="compact"
                hide-details
                :label="$t('Add phrase to intent')"
                :placeholder="$t('Voice phrase placeholder')"
                prepend-inner-icon="mdi-message-plus-outline"
                @update:model-value="drafts[intent.id] = $event"
                @keyup.enter="addPhrase(intent)"
              />
              <VBtn
                color="primary"
                variant="tonal"
                prepend-icon="mdi-plus"
                :loading="false"
                :disabled="!draftValue(intent)"
                :text="$t('Add')"
                @click="addPhrase(intent)"
              />
            </div>
            <VAlert
              v-if="addErrors[intent.id]"
              class="mb-3"
              variant="tonal"
              density="compact"
              color="error"
              closable
              :text="addErrors[intent.id]"
              @click:close="addErrors = {...addErrors, [intent.id]: ''}"
            />

            <VList
              v-if="intent.phrases.length"
              density="compact"
              class="pa-0"
            >
              <VListItem
                v-for="phrase in intent.phrases"
                :key="phrase.id"
                class="px-2 rounded mb-1"
                border
              >
                <template #prepend>
                  <VSwitch
                    :model-value="phrase.enabled"
                    color="primary"
                    density="compact"
                    hide-details
                    class="mr-2"
                    @update:model-value="togglePhrase(phrase, $event)"
                  />
                </template>
                <VListItemTitle
                  class="text-body-2"
                  :class="!phrase.enabled ? 'text-disabled' : ''"
                >
                  {{ phrase.phrase }}
                </VListItemTitle>
                <VListItemSubtitle class="text-caption">
                  {{ phrase.is_builtin ? $t('Built-in phrase') : $t('Custom phrase') }}
                  · {{ phrase.enabled ? $t('Enabled') : $t('Disabled') }}
                </VListItemSubtitle>
                <template #append>
                  <VBtn
                    icon="mdi-pencil-outline"
                    variant="text"
                    size="small"
                    density="compact"
                    :title="$t('Edit')"
                    @click="openEditPhrase(phrase)"
                  />
                  <VBtn
                    icon="mdi-trash-can-outline"
                    variant="text"
                    size="small"
                    density="compact"
                    color="error"
                    :title="$t('Delete')"
                    @click="removePhrase(phrase)"
                  />
                </template>
              </VListItem>
            </VList>
            <VAlert
              v-else
              variant="tonal"
              density="compact"
              color="grey"
              :text="hasFilter ? $t('No phrases match filter') : $t('No phrases yet')"
            />
          </VExpansionPanelText>
        </VExpansionPanel>
      </VExpansionPanels>
    </VCardText>

    <VDialog
      v-model="editDialog"
      persistent
      max-width="520"
    >
      <VCard :title="$t('Edit phrase')">
        <VCardText>
          <VTextField
            v-model="editForm.phrase"
            :label="$t('Phrase text')"
            prepend-inner-icon="mdi-message-text-outline"
            autofocus
            @keyup.enter="saveEditPhrase"
          />
          <VSwitch
            v-model="editForm.enabled"
            class="mt-3"
            color="primary"
            hide-details
            :label="$t('Enabled')"
          />
          <VAlert
            v-if="editError"
            class="mt-3"
            variant="tonal"
            density="compact"
            color="error"
            :text="editError"
          />
        </VCardText>
        <VCardActions>
          <VSpacer/>
          <VBtn
            variant="text"
            :text="$t('Cancel')"
            @click="editDialog = false"
          />
          <VBtn
            color="primary"
            variant="tonal"
            :loading="editSaving"
            :disabled="!editForm.phrase.trim()"
            :text="$t('Save')"
            @click="saveEditPhrase"
          />
        </VCardActions>
      </VCard>
    </VDialog>

    <ConfirmationDialog ref="conf"/>
  </VCard>
</template>
