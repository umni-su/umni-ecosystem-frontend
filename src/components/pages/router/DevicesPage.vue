<script>
import DeviceCardItem from '../../chunks/device/DeviceCardItem.vue'
import DeviceFilter from '../../chunks/device/DeviceFilter.vue'
import PageActions from '../../chunks/PageActions.vue'

export default {
  name: 'DevicesPage',
  components: {
    PageActions,
    DeviceFilter,
    DeviceCardItem
  },
  data() {
    return {
      filters: {
        location_id: null,
        status: 'all',
        plugin_id: null
      }
    }
  },
  computed: {
    devices() {
      return this.$store.getters['devices/getDevices']
    },
    locations() {
      return this.$store.getters['locations/getLocations']
    },
    pluginOptions() {
      const plugins = new Map()
      this.devices.forEach(device => {
        if (device.plugin?.id) {
          plugins.set(device.plugin.id, {
            id: device.plugin.id,
            title: device.plugin.display_name || device.plugin.name
          })
        }
      })
      return [...plugins.values()]
    },
    filteredDevices() {
      return this.devices.filter(device => {
        const locationId = this.filters.location_id
        if (locationId !== null && locationId !== undefined) {
          if (locationId === 0) {
            if (device.location_id !== null && device.location_id !== undefined) {
              return false
            }
          } else if (device.location_id !== locationId) {
            return false
          }
        }
        if (this.filters.status === 'online' && !device.online) {
          return false
        }
        if (this.filters.status === 'offline' && device.online) {
          return false
        }
        const pluginId = this.filters.plugin_id
        if (pluginId !== null && pluginId !== undefined && device.plugin?.id !== pluginId) {
          return false
        }
        return true
      })
    }
  },
  async mounted() {
    this.$store.commit('setTitle', this.$t('Devices'))
    await Promise.all([
      this.getDevices(),
      this.$store.dispatch('locations/getLocations').catch(() => {})
    ])
  },
  methods: {
    emptyFilters() {
      return {
        location_id: null,
        status: 'all',
        plugin_id: null
      }
    },
    resetFilters() {
      this.filters = this.emptyFilters()
    },
    async getDevices() {
      await this.$store.dispatch('devices/getDevices')
    },
    triggerScanModal() {
      this.$store.commit('devices/setScanMode', true)
    }
  }
}
</script>

<template>
  <VContainer
    v-if="devices.length > 0"
    fluid
  >
    <DeviceFilter
      v-model="filters"
      class="mb-4"
      :locations="locations"
      :plugins="pluginOptions"
      :shown="filteredDevices.length"
      :total="devices.length"
    />
    <VRow v-if="filteredDevices.length">
      <DeviceCardItem
        v-for="device in filteredDevices"
        :key="device.id"
        :device="device"
        @click="$router.push({name: 'device', params: {id:device.id}})"
      />
    </VRow>
    <VEmptyState v-else>
      <template #title>{{ $t('No results') }}</template>
      <template #actions>
        <VBtn
          variant="tonal"
          prepend-icon="mdi-filter-remove-outline"
          :text="$t('Reset filters')"
          @click="resetFilters"
        />
      </template>
    </VEmptyState>
    <VBtn
      v-tooltip="$t('Add device')"
      class="abs"
      size="x-large"
      rounded="pill"
      variant="elevated"
      icon="mdi-plus"
      color="primary"
      @click="triggerScanModal"
    />
  </VContainer>
  <VEmptyState v-else>
    <template #title>{{ $t('Empty') }}</template>
    <template #text>{{ $t('No devices available. Start a scan to find devices.') }}</template>
    <template #actions>
      <VBtn
        :text="$t('Scan')"
        variant="elevated"
        prepend-icon="mdi-magnify"
        color="primary"
        @click="triggerScanModal"
      />
    </template>
  </VEmptyState>
</template>

<style scoped>
.abs {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 10;
}
</style>
