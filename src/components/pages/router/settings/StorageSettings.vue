<script>
import StorageListItem from '../../../chunks/storage/StorageListItem.vue'
import ModalDialog from '../../../chunks/ModalDialog.vue'
import {
  createManyNotifications,
  createSuccessNotification,
  createWarningNotification
} from '../../../../js/helpers/notificationHelper.js'
import ConfirmationDialog from '../../../chunks/ConfirmationDialog.vue'
import {storageIcon} from '../../../../js/helpers/storageHelper.js'

export default {
  name: 'StorageSettings',
  components: {ConfirmationDialog, ModalDialog, StorageListItem},
  data() {
    return {
      open: false,
      model: {
        active: true,
        type: 'local',
        options: {}
      }
    }
  },
  computed: {
    storages() {
      return this.$store.getters['getStorages']
    },
    types() {
      return this.$store.getters['getStorageTypes']
    },
    loading() {
      return this.$store.getters['isLoading']
    },
    title() {
      return this.model.hasOwnProperty('id') ? this.$t('Edit storage') : this.$t('Add storage')
    },
    typeInfo() {
      return this.types.find((item) => item.type === (this.model.type || 'local'))
    },
    fields() {
      if (!this.typeInfo) {
        return {}
      }
      return this.typeInfo.options_schema.fields || {}
    }
  },
  async created() {
    await this.getStorageTypes()
  },
  methods: {
    storageIcon,
    async getStorageTypes() {
      await this.$store.dispatch('getStorageTypes')
    },
    async getStorages() {
      await this.$store.dispatch('getStorages')
    },
    async deleteStorage(storage) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete storage'),
        message: this.$t('All data will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (ok) {
        if (await this.$store.dispatch('deleteStorage', storage.id)) {
          this.$store.commit('addNotification', createWarningNotification(this.$t('Deleted')))
        }
      }

    },
    async saveStorage() {
      const method = this.model.hasOwnProperty('id') ? 'updateStorage' : 'addStorage'
      const payload = {
        ...this.model,
        type: this.model.type || 'local',
        options: {...(this.model.options || {})}
      }
      if ((payload.type === 'local' || payload.type === 'nfs') && payload.options.path) {
        payload.path = payload.options.path
      }
      const res = await this.$store.dispatch(method, payload).catch(e => {
        const detail = e.response?.data?.detail ?? e.response?.data?.message ?? e.message
        this.$store.commit('addNotification', createManyNotifications('error', detail))
      })
      if (res) {
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
        this.model = {
          active: true,
          type: 'local',
          options: {}
        }
        this.open = false
      }
    },
    onTypeChange(type) {
      this.model.type = type
      this.model.options = {}
      this.model.path = null
    },
    openModal(storage = {}) {
      const type = storage.type || 'local'
      const options = {...(storage.options || {})}
      const info = this.types.find((item) => item.type === type)
      if ((type === 'local' || type === 'nfs') && !options.path && storage.path) {
        options.path = storage.path
      }
      if (info) {
        Object.entries(info.options_schema.fields || {}).forEach(([key, field]) => {
          if (field.is_sensitive && typeof options[key] === 'string' && options[key].startsWith('gAAAAA')) {
            options[key] = ''
          }
        })
      }
      this.model = {
        ...storage,
        type,
        active: storage.active ?? true,
        options
      }
      this.open = true
    }
  }
}
</script>

<template>
  <VCard
    variant="text"
    class="mt-3"
    :loading="loading"
  >
    <template #append>
      <VBtn
        variant="plain"
        density="comfortable"
        icon="mdi-plus"
        color="default"
        @click="openModal({active:true})"
      />
      <VBtn
        variant="plain"
        density="comfortable"
        icon="mdi-reload"
        color="default"
        :disabled="loading"
        :loading="loading"
        @click="getStorages()"
      />
    </template>
    <template #title>
      {{ $t('Storage settings') }}
    </template>
    <template #text>
      <VList>
        <StorageListItem
          v-for="storage in storages"
          :key="storage.id"
          :storage="storage"
          @on-click="openModal(storage)"
          @on-edit="openModal(storage)"
          @on-delete="deleteStorage(storage)"
        />
      </VList>
    </template>
    <ModalDialog
      v-model="open"
      :title="title"
    >
      <VTextField
        v-model="model.name"
        class="mb-4"
        :label="$t('Name')"
      />
      <VSelect
        :model-value="model.type || 'local'"
        class="mb-4"
        :label="$t('Type')"
        :items="types"
        item-title="name"
        item-value="type"
        @update:model-value="onTypeChange"
      >
        <template #prepend-item>
          <VIcon
            :icon="storageIcon(model.type || 'local')"
            class="mr-2"
          />
        </template>
        <template #item="{ props: itemProps, item }">
          <VListItem
            v-bind="itemProps"
            :prepend-icon="storageIcon(item.type)"
            :subtitle="item.description"
          />
        </template>
      </VSelect>
      <template
        v-for="(field, key) in fields"
        :key="key"
      >
        <VCheckbox
          v-if="field.ui_type === 'checkbox'"
          v-model="model.options[key]"
          hide-details
          class="mb-2"
          :label="field.label"
        />
        <VTextField
          v-else
          v-model="model.options[key]"
          class="mb-2"
          :label="field.label"
          :hint="field.description"
          persistent-hint
          :required="field.required"
          :type="field.ui_type === 'password' ? 'password' : (field.ui_type === 'number' ? 'number' : 'text')"
          :autocomplete="field.ui_type === 'password' ? 'new-password' : 'off'"
        />
      </template>
      <VCheckbox
        v-model="model.active"
        hide-details
        :true-value="true"
        :false-value="false"
        :label="$t('Is active')"
      />
      <template #actions>
        <VBtn
          :text="$t('Save')"
          :disabled="loading"
          :loading="loading"
          prepend-icon="mdi-content-save"
          @click="saveStorage"
        />
      </template>
    </ModalDialog>
    <ConfirmationDialog ref="conf"/>
  </VCard>
</template>

<style scoped>

</style>
