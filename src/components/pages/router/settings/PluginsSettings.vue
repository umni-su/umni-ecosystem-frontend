<script>
import PluginCardItem from '../../../chunks/plugins/PluginCardItem.vue'
import ModalDialog from '../../../chunks/ModalDialog.vue'
import {createErrorNotification, createSuccessNotification} from '../../../../js/helpers/notificationHelper.js'

export default {
  name: 'PluginsSettings',
  components: {PluginCardItem, ModalDialog},
  data() {
    return {
      tab: 'installed',
      search: '',
      storeLoading: false,
      uploadLoading: false,
      installing: null,
      detailsOpened: false,
      detailsPlugin: null,
      catalogError: null,
      zipInputKey: 0
    }
  },
  computed: {
    plugins() {
      return this.$store.getters['plugins/getPlugins']
    },
    catalog() {
      return this.$store.getters['plugins/getCatalog']
    },
    isAdmin() {
      return !!this.$store.getters['getUser']?.is_superuser
    },
    filteredCatalog() {
      const q = (this.search || '').trim().toLowerCase()
      if (!q) {
        return this.catalog
      }
      return this.catalog.filter(p => {
        const haystack = [
          p.id,
          p.display_name,
          p.summary,
          p.author,
          ...(p.tags || [])
        ].join(' ').toLowerCase()
        return haystack.includes(q)
      })
    }
  },
  async created() {
    await this.reload()
  },
  methods: {
    errorText(e) {
      return e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Error'
    },
    async reload() {
      try {
        await this.$store.dispatch('plugins/getPlugins')
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
      }
    },
    async loadStore(refresh = false) {
      this.storeLoading = true
      this.catalogError = null
      try {
        if (refresh) {
          await this.$store.dispatch('plugins/refreshStore')
        } else {
          await this.$store.dispatch('plugins/getStoreCatalog', false)
        }
      } catch (e) {
        this.catalogError = this.errorText(e)
      } finally {
        this.storeLoading = false
      }
    },
    async onTabChange() {
      if (this.tab === 'store' && !this.catalog.length && !this.storeLoading) {
        await this.loadStore(false)
      }
    },
    chooseZip() {
      if (!this.isAdmin || this.uploadLoading) return
      this.$refs.zipInput?.click()
    },
    async onZipSelected(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      if (!file.name.toLowerCase().endsWith('.zip')) {
        this.$store.commit('addNotification', createErrorNotification('Нужен ZIP-архив'))
        return
      }
      this.uploadLoading = true
      try {
        const res = await this.$store.dispatch('plugins/uploadPlugin', file)
        this.$store.commit('addNotification', createSuccessNotification(`Плагин ${res.display_name || res.name} установлен`))
        await this.reload()
        if (this.tab === 'store') {
          await this.loadStore(false)
        }
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
      } finally {
        this.uploadLoading = false
      }
    },
    async installFromStore(item) {
      if (!this.isAdmin || this.installing) return
      this.installing = item.id
      try {
        const version = item.latest_version || undefined
        const res = await this.$store.dispatch('plugins/installStorePlugin', {
          plugin_id: item.id,
          version
        })
        this.$store.commit('addNotification', createSuccessNotification(`Плагин ${res.display_name || res.name} установлен`))
        await this.reload()
        await this.loadStore(false)
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(this.errorText(e)))
      } finally {
        this.installing = null
      }
    },
    openDetails(item) {
      this.detailsPlugin = item
      this.detailsOpened = true
    }
  }
}
</script>
<template>
  <VSheet>
    <VCard class="mb-3">
      <template #title>
        {{ $t('Plugins') }}
      </template>
      <template #append>
        <VBtn
          v-if="isAdmin"
          prepend-icon="mdi-upload"
          :loading="uploadLoading"
          density="comfortable"
          @click="chooseZip"
        >
          Установить из ZIP
        </VBtn>
        <input
          :key="zipInputKey"
          ref="zipInput"
          type="file"
          accept=".zip"
          class="d-none"
          @change="onZipSelected"
        />
      </template>
      <VCardText>
        <VTabs
          v-model="tab"
          @update:model-value="onTabChange"
        >
          <VTab value="installed">Установленные</VTab>
          <VTab value="store">Магазин</VTab>
        </VTabs>
      </VCardText>
    </VCard>

    <template v-if="tab === 'installed'">
      <VRow v-if="plugins.length">
        <VCol
          v-for="plugin in plugins"
          :key="plugin.id"
          cols="12"
          md="4"
          sm="6"
        >
          <PluginCardItem
            :plugin="plugin"
            @changed="reload"
          />
        </VCol>
      </VRow>
      <VAlert
        v-else
        type="info"
        variant="tonal"
      >
        Плагины пока не установлены
      </VAlert>
    </template>

    <template v-else>
      <VCard class="mb-3">
        <VCardText class="d-flex ga-2 align-center flex-wrap">
          <VTextField
            v-model="search"
            prepend-inner-icon="mdi-magnify"
            label="Поиск плагинов"
            class="flex-grow-1"
            hide-details
          />
          <VBtn
            prepend-icon="mdi-refresh"
            :loading="storeLoading"
            density="comfortable"
            variant="tonal"
            @click="loadStore(true)"
          >
            {{ $t('Refresh') }}
          </VBtn>
        </VCardText>
      </VCard>
      <VAlert
        v-if="catalogError"
        type="error"
        variant="tonal"
        class="mb-3"
      >
        {{ catalogError }}
      </VAlert>
      <div v-if="storeLoading" class="text-center py-6">
        <VProgressCircular indeterminate color="primary"/>
      </div>
      <VRow v-else-if="filteredCatalog.length">
        <VCol
          v-for="item in filteredCatalog"
          :key="item.id"
          cols="12"
          md="4"
          sm="6"
        >
          <VCard class="h-100 d-flex flex-column">
            <VCardItem>
              <template #prepend>
                <VAvatar
                  v-if="item.icon_url"
                  rounded
                  size="56"
                >
                  <VImg :src="item.icon_url" :alt="item.display_name"/>
                </VAvatar>
                <VAvatar
                  v-else
                  rounded
                  size="56"
                  color="primary"
                  variant="tonal"
                >
                  <VIcon icon="mdi-puzzle-outline"/>
                </VAvatar>
              </template>
              <VCardTitle>{{ item.display_name }}</VCardTitle>
              <VCardSubtitle>{{ item.author }}</VCardSubtitle>
            </VCardItem>
            <VCardText class="flex-grow-1">
              <div class="mb-2">{{ item.summary }}</div>
              <div class="d-flex flex-wrap ga-1">
                <VChip
                  v-if="item.installed"
                  size="small"
                  color="success"
                  variant="tonal"
                >
                  {{ item.installed_version }}
                </VChip>
                <VChip
                  v-if="item.update_available"
                  size="small"
                  color="warning"
                  variant="tonal"
                >
                  Доступно обновление
                </VChip>
                <VChip
                  v-for="tag in item.tags || []"
                  :key="tag"
                  size="small"
                  variant="outlined"
                >
                  {{ tag }}
                </VChip>
              </div>
            </VCardText>
            <VCardActions>
              <VBtn
                size="small"
                variant="text"
                prepend-icon="mdi-information-outline"
                @click="openDetails(item)"
              >
                {{ $t('Details') }}
              </VBtn>
              <VSpacer/>
              <VBtn
                v-if="!item.installed || item.update_available"
                size="small"
                :disabled="!isAdmin"
                :loading="installing === item.id"
                prepend-icon="mdi-download"
                @click="installFromStore(item)"
              >
                {{ item.installed ? 'Обновить' : $t('Install') }}
              </VBtn>
              <VChip
                v-else
                size="small"
                color="success"
                variant="tonal"
              >
                Установлен
              </VChip>
            </VCardActions>
          </VCard>
        </VCol>
      </VRow>
      <VAlert
        v-else
        type="info"
        variant="tonal"
      >
        Ничего не найдено
      </VAlert>
    </template>

    <ModalDialog
      v-model="detailsOpened"
      :title="detailsPlugin?.display_name"
      :subtitle="detailsPlugin?.author"
    >
      <div v-if="detailsPlugin" class="plugin-details">
        <div class="d-flex flex-wrap ga-1 mb-3">
          <VChip
            v-if="detailsPlugin.latest_version"
            size="small"
            variant="tonal"
          >
            v{{ detailsPlugin.latest_version }}
          </VChip>
          <VChip
            v-for="tag in detailsPlugin.tags || []"
            :key="tag"
            size="small"
            variant="outlined"
          >
            {{ tag }}
          </VChip>
        </div>
        <VImg
          v-for="(shot, index) in detailsPlugin.screenshots || []"
          :key="index"
          :src="shot"
          class="mb-2 rounded"
          cover
        />
        <div class="plugin-description">{{ detailsPlugin.description || detailsPlugin.summary }}</div>
      </div>
      <template #actions>
        <VBtn
          v-if="detailsPlugin && (!detailsPlugin.installed || detailsPlugin.update_available)"
          :disabled="!isAdmin"
          :loading="installing === detailsPlugin.id"
          prepend-icon="mdi-download"
          @click="installFromStore(detailsPlugin)"
        >
          {{ detailsPlugin.installed ? 'Обновить' : $t('Install') }}
        </VBtn>
      </template>
    </ModalDialog>
  </VSheet>
</template>

<style scoped>
.plugin-description {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 0.9rem;
  line-height: 1.5;
}
</style>
