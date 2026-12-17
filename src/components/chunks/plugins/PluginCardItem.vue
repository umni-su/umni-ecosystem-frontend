<script>
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'
import ConfirmationDialog from '../ConfirmationDialog.vue'
import ModalDialog from '../ModalDialog.vue'
import MarkdownView from '../MarkdownView.vue'
import ConfigurationDynamicField from '../configuration/ConfigurationDynamicField.vue'

export default {
  name: 'PluginCardItem',
  components: {ConfigurationDynamicField, ModalDialog, MarkdownView, ConfirmationDialog},
  emits: ['changed'],
  props: {
    plugin: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      src: null,
      active: false,
      loading: false,
      opened: false,
      readmeOpened: false,
      readmeLoading: false,
      readmeContent: '',
      config: {}
    }
  },
  computed: {
    isCore() {
      return this.plugin.is_core
    },
    isInstalled() {
      return this.plugin.installed !== false
    },
    hasError() {
      return this.plugin.status === 'error' && !!this.plugin.error_message
    }
  },
  watch: {
    'plugin.active': function (value) {
      this.active = value
    },
    'plugin.version': function () {
      this.getImage()
    }
  },
  async created() {
    await this.getImage()
    this.active = this.plugin.active
  },
  methods: {
    errorText(e) {
      return e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Error'
    },
    async getImage() {
      try {
        this.src = await this.$store.dispatch('plugins/getPluginLogo', this.plugin.name)
      } catch (e) {
        this.src = null
      }
    },
    async togglePluginState() {
      const active = !this.active
      const ok = await this.$refs.confirm.show({
        title: this.$t('Change plugin state'),
        message: active ? this.$t('Plugin will be started') : this.$t('Plugin will be stopped'),
        okText: active ? this.$t('Enable') : this.$t('Disable'),
        okIcon: active ? 'mdi-power' : 'mdi-power-off'
      })
      if (ok) {
        this.loading = true
        const res = await this.$store.dispatch('plugins/toggleState', {
          plugin_id: this.plugin.id,
          active: active
        }).catch((e) => {
          this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
        }).finally(() => {
          this.loading = false
        })
        if (res) {
          this.$store.commit('addNotification', createSuccessNotification(res.message))
          this.active = active
          this.$store.commit('plugins/addPlugin', {...this.plugin, ...{active: this.active}})
          this.$emit('changed')
        } else {
          this.$emit('changed')
        }
      }
    },
    async getSchema() {
      this.loading = true
      try {
        this.config = await this.$store.dispatch('plugins/getPluginSchema', this.plugin.id)
        this.opened = true
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
      } finally {
        this.loading = false
      }
    },
    async getReadme() {
      this.readmeLoading = true
      try {
        this.readmeContent = await this.$store.dispatch('plugins/getPluginReadme', this.plugin.name)
        this.readmeOpened = true
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
      } finally {
        this.readmeLoading = false
      }
    },
    async savePluginSchema() {
      if (!this.config.fields) {
        return
      }
      const fields = {}
      Object.keys(this.config.fields).map(key => {
        fields[key] = this.config.fields[key].value
        return key
      })
      this.loading = true
      try {
        const res = await this.$store.dispatch('plugins/savePluginSchema', {
          id: this.plugin.id,
          config: {
            name: this.config.model_name,
            schema: fields
          }
        })
        if (res) {
          this.config = res
          this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
          this.$emit('changed')
        }
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
      } finally {
        this.loading = false
      }
    },
    async removePlugin(purge) {
      const ok = await this.$refs.confirm.show({
        title: purge ? 'Удалить плагин и все данные' : 'Удалить плагин',
        message: purge
          ? 'Будут удалены файлы плагина и все его данные. Устройства и правила должны быть удалены заранее.'
          : 'Файлы плагина будут удалены, настройки и устройства сохранятся для переустановки.',
        okText: this.$t('Delete'),
        okColor: 'error',
        okIcon: 'mdi-delete'
      })
      if (ok) {
        this.loading = true
        try {
          const res = await this.$store.dispatch('plugins/deletePlugin', {
            id: this.plugin.id,
            purge: purge
          })
          this.$store.commit('addNotification', createSuccessNotification(res.message))
          this.$emit('changed')
        } catch (e) {
          this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
        } finally {
          this.loading = false
        }
      }
    }
  }
}
</script>
<template>
  <VCard
    :disabled="loading"
    :loading="loading"
    hover
    class="text-center pt-4 h-100"
  >
    <VCardTitle>
      <VImg
        v-if="src"
        class="mx-auto mb-2"
        max-width="170"
        max-height="70"
        :src="src"
      />
      {{ plugin.display_name }}
    </VCardTitle>
    <VCardSubtitle>
      {{ plugin.description }}
    </VCardSubtitle>
    <VCardSubtitle class="pt-2 d-flex flex-wrap justify-center ga-1">
      <VChip
        v-if="plugin.status"
        size="small"
        :color="plugin.status === 'error' ? 'error' : (plugin.status === 'running' ? 'success' : 'default')"
        variant="tonal"
      >
        {{ plugin.status }}
      </VChip>
      <VChip
        v-if="!isInstalled"
        size="small"
        color="warning"
        variant="tonal"
      >
        Не установлен
      </VChip>
      <VBtn
        prepend-icon="mdi-account"
        variant="text"
        color="default"
        readonly
        density="comfortable"
        size="small"
        :text="plugin.author"
      />
      <VBtn
        prepend-icon="mdi-tag"
        variant="text"
        color="default"
        readonly
        density="comfortable"
        size="small"
        :text="plugin.version"
      />
    </VCardSubtitle>
    <VCardText v-if="hasError">
      <VAlert
        density="compact"
        type="error"
        variant="tonal"
        class="text-caption text-left"
      >
        {{ plugin.error_message }}
      </VAlert>
    </VCardText>
    <VCardActions class="px-4 justify-center">
      <VBtn
        v-if="!isCore && isInstalled"
        size="small"
        density="comfortable"
        icon="mdi-power-standby"
        :color="active ? 'success' : 'grey'"
        :variant="active ? 'tonal' : 'plain'"
        @click="togglePluginState"
      />
      <VBtn
        v-if="isInstalled"
        size="small"
        density="comfortable"
        color="default"
        icon="mdi-cog"
        @click="getSchema"
      />
      <VBtn
        v-if="isInstalled"
        size="small"
        density="comfortable"
        color="default"
        icon="mdi-book-open-variant"
        :loading="readmeLoading"
        v-tooltip="'README'"
        @click="getReadme"
      />
      <VBtn
        v-if="!isCore"
        size="small"
        density="comfortable"
        color="default"
        icon="mdi-delete-outline"
        v-tooltip="'Удалить плагин (данные сохранить)'"
        @click="removePlugin(false)"
      />
      <VBtn
        v-if="!isCore"
        size="small"
        density="comfortable"
        color="error"
        icon="mdi-delete-forever"
        v-tooltip="'Удалить плагин и все данные'"
        @click="removePlugin(true)"
      />
      <VBtn
        v-if="plugin.url"
        size="small"
        density="comfortable"
        color="default"
        icon="mdi-open-in-new"
        :href="plugin.url"
        target="_blank"
      />
    </VCardActions>
    <ModalDialog
      v-if="config.fields"
      v-model="opened"
      :title="plugin.display_name"
    >
      <ConfigurationDynamicField
        v-for="(field, key) in config.fields"
        :key="key"
        v-model="config.fields[key].value"
        class="mb-4"
        :field="field"
      />
      <template #actions>
        <VBtn
          :text="$t('Save')"
          prepend-icon="mdi-content-save"
          @click="savePluginSchema"
        />
      </template>
    </ModalDialog>
    <ModalDialog
      v-model="readmeOpened"
      :title="`${plugin.display_name} — README`"
      :width="780"
    >
      <MarkdownView :source="readmeContent"/>
    </ModalDialog>
    <ConfirmationDialog ref="confirm"/>
  </VCard>
</template>

<style scoped>

</style>
