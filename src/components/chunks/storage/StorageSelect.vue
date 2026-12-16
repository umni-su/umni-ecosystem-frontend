<script>
import {storageIcon} from '../../../js/helpers/storageHelper.js'

export default {
  name: 'StorageSelect',
  props: {
    modelValue: {
      type: Number,
      default: null
    },
    role: {
      type: String,
      default: 'stream'
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      value: null
    }
  },
  computed: {
    storages() {
      return this.$store.getters['getStorages']
    },
    filteredStorages() {
      return this.storages.filter((storage) => {
        if (!storage.capabilities || storage.capabilities.length === 0) {
          return true
        }
        return storage.capabilities.includes(this.role)
      })
    }
  },
  methods: {
    storageIcon,
    itemProps(item) {
      const raw = item?.raw || item || {}
      return {
        prependIcon: storageIcon(raw.type),
        subtitle: raw.type
      }
    }
  },
  async created() {
    if (this.storages.length === 0) {
      await this.$store.dispatch('getStorages')
    }
    if (this.modelValue !== null) {
      this.value = this.modelValue
    }
    this.$emit('update:model-value', this.value)
  }
}
</script>

<template>
  <VSelect
    v-model="value"
    :label="$t('Storage')"
    :items="filteredStorages"
    :item-props="itemProps"
    item-title="name"
    item-value="id"
    @update:model-value="$emit('update:model-value', value)"
  />
</template>

<style scoped>

</style>
