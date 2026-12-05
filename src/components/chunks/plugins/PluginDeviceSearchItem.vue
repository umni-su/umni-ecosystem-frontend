<script>
import DeviceAuthChip from '../device/DeviceAuthChip.vue'

export default {
  name: 'PluginDeviceSearchItem',
  components: {DeviceAuthChip},
  props: {
    item: {
      type: Object,
      required: true
    }
  },
  computed: {
    exists() {
      return this.item?.exists
    }
  },
  data() {
    return {
      more: false
    }
  }
}
</script>

<template>
  <VCard :disabled="exists">
    <template #append>
      <VBtn
        variant="plain"
        density="comfortable"
        color="default"
        rounded="pill"
        :icon="more? 'mdi-chevron-up' : 'mdi-chevron-down'"
        @click="more=!more"
      />
      <slot name="append"/>
    </template>
    <template #title>
      {{ item.name }}
    </template>
    <template #subtitle>
      <span v-if="item.title">{{ item.title }} · </span>{{ item.external_id }}
      <DeviceAuthChip
        class="ml-2"
        :state="item.auth_state"
      />
    </template>
    <template
      #text
      v-if="more"
    >
      <pre>{{ item }}</pre>
    </template>
  </VCard>
</template>

<style scoped>

</style>