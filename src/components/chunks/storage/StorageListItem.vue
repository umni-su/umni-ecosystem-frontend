<script>
import formatBytes from '../../../js/helpers/formatBytes.js'
import {storageIcon, storageSubtitle} from '../../../js/helpers/storageHelper.js'

export default {
  name: 'StorageListItem',
  methods: {formatBytes, storageIcon, storageSubtitle},
  props: {
    storage: {
      type: Object,
      required: true
    }
  },
  emits: ['on-click', 'on-edit', 'on-delete'],
  data() {
    return {
      size: null,
      usage: null,
      online: this.storage.online,
      lastError: this.storage.last_error
    }
  },
  computed: {
    lastMessage() {
      return this.$store.getters['getWsLastMessage']
    },
    isOffline() {
      return this.online === false
    },
    isMeasured() {
      return this.size !== null && this.usage !== null
    },
    hasQuota() {
      return !!this.usage?.total
    },
    totalText() {
      const total = formatBytes(this.usage?.total ?? 0)
      return `${total.val} ${total.size}`
    },
    usedText() {
      const used = formatBytes(this.usage?.used ?? 0)
      return `${used.val} ${used.size}`
    }
  },
  watch: {
    storage: {
      handler(val) {
        this.online = val.online
        this.lastError = val.last_error
      },
      deep: true
    },
    lastMessage: {
      deep: true,
      handler(newVal) {
        if (newVal.topic === 'storage.size' && newVal.storage_id === this.storage.id) {
          this.size = formatBytes(newVal.size)
          this.usage = newVal.usage
        }
        if (newVal.topic === 'storage.status' && newVal.storage_id === this.storage.id) {
          this.online = newVal.online
          this.lastError = newVal.last_error
        }
      }
    }
  }
}
</script>

<template>
  <VListItem
    :class="{'opacity-50':!storage.active}"
    :title="storage.name"
    :subtitle="storageSubtitle(storage)"
    @click="$emit('on-click',storage)"
  >
    <VProgressLinear
      v-if="isMeasured && hasQuota"
      v-tooltip="$t('Used: {used} of {total}', {used: usedText, total: totalText})"
      :max="100"
      :model-value="usage.used_total"
      color="primary"
      height="6"
      class="my-2"
    />
    <VChip
      v-else-if="isMeasured"
      v-tooltip="$t('Used: {size}', {size: usedText})"
      size="x-small"
      variant="tonal"
      color="primary"
      class="my-2"
    >
      {{ usedText }}
    </VChip>
    <VProgressLinear
      v-else
      height="6"
      class="my-2"
      color="secondary"
      disabled
      indeterminate
    />
    <template #prepend>
      <VBtn
        :icon="storageIcon(storage.type)"
        variant="text"
        readonly
        color="default"
        class="opacity-100"
      />
    </template>
    <template #append>
      <VIcon
        v-if="isOffline"
        v-tooltip="lastError || $t('Offline')"
        icon="mdi-lan-disconnect"
        color="error"
        class="mr-1"
      />
      <VBtn
        color="default"
        icon="mdi-pencil"
        variant="plain"
        density="comfortable"
        @click.stop="$emit('on-edit',storage)"
      />
      <VBtn
        color="error"
        icon="mdi-trash-can"
        class="ml-2"
        variant="plain"
        density="comfortable"
        @click.stop="$emit('on-delete',storage)"
      />
    </template>
  </VListItem>
</template>

<style scoped>

</style>
