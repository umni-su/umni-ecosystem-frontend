<script>
import {
  createErrorNotification,
  createSuccessNotification
} from '../../../js/helpers/notificationHelper.js'
import DeviceCardCharacteristicItem from './DeviceCardCharacteristicItem.vue'
import DeviceAuthChip from './DeviceAuthChip.vue'
import LocationPreview from '../location/LocationPreview.vue'
import LocationAssignModal from '../location/LocationAssignModal.vue'

export default {
  name: 'DeviceInfoCard',
  components: {LocationAssignModal, LocationPreview, DeviceCardCharacteristicItem, DeviceAuthChip},
  props: {
    device: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      src: null,
      showLocationModal: false,
      locationLoading: false
    }
  },
  computed: {
    token() {
      return this.$store.state.token
    },
    lastSyncFromNow() {
      return this.$moment(this.device.last_sync).fromNow()
    },
    typeStr() {
      return this.device.plugin.name
    },
    name() {
      return this.device.title ? `${this.device.title.toUpperCase()} (${this.device.name.toUpperCase()})` : this.device.name.toUpperCase()
    },
    online() {
      return this.device?.online
    },
    authState() {
      if (!this.online) return null
      return this.device?.meta?.umni?.auth ?? null
    },
    memoryUsage() {
      return 100 - (this.device?.free_heap * 100 / this.device.total_heap)
    },
    memoryColor() {
      if (this.memoryUsage <= 50) return 'green'
      if (this.memoryUsage > 50 && this.memoryUsage < 75) return 'orange'
      if (this.memoryUsage > 75) return 'red'
      return 'grey'
    }
  },
  async created() {
    await this.getImage()
  },
  methods: {
    async setCover(e) {
      this.cover = e.target.files[0]
      const ok = await this.$store.dispatch('devices/updateDeviceCover', {
        id: this.device.id,
        cover: this.cover
      })
      if (ok) {
        await this.getImage()
      }
    },
    async getImage() {
      if (this.device) {
        this.src = await this.$store.dispatch('devices/getDeviceCover', this.device.id)
      }
    },
    async locateDevice() {
      this.disabled = true
      const success = await this.$store.dispatch('devices/locateDevice', this.device.id).finally(() => {
        this.disabled = false
      })
      if (success) {
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Success')))
      }
    },
    async assignLocation(locationId) {
      this.locationLoading = true
      try {
        const res = await this.$store.dispatch('devices/updateDevice', {
          id: this.device.id,
          location_id: locationId
        })
        if (res) {
          this.showLocationModal = false
          this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
        }
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          e?.response?.data?.detail || this.$t('Error')
        ))
      } finally {
        this.locationLoading = false
      }
    }
  }
}
</script>

<template>
  <VSheet v-if="device">
    <VCard
      :disabled="!online"
      width="100%"
    >
      <VCardSubtitle class="d-flex justify-space-between align-center mt-2">
        <VChip
          class="mr-4"
          color="primary"
          density="compact"
          :text="typeStr"
        />
        <VSheet>
          <VMenu>
            <template #activator="{props}">
              <VBtn
                density="comfortable"
                variant="plain"
                v-bind="props"
                icon="mdi-dots-vertical"
                color="default"
              />
            </template>
            <input
              ref="cover"
              type="file"
              class="d-none"
              accept="image/*"
              @change="setCover"
            >
            <VList>
              <VListItem
                prepend-icon="mdi-camera"
                :title="$t('Change cover')"
                @click="$refs.cover.click()"
              />
              <VListItem
                prepend-icon="mdi-trash-can"
                color="red"
                :title="$t('Delete')"
              />
            </VList>
          </VMenu>
        </VSheet>
      </VCardSubtitle>
      <VCardSubtitle>
        {{ $t('Last update') }}: {{ lastSyncFromNow }}
      </VCardSubtitle>
      <VCardText>
        <VSheet
          v-if="device.photo !== null && src !== null"
          class="mb-2"
        >
          <VImg
            height="120"
            cover
            :src="src"
          />
        </VSheet>
        <DeviceCardCharacteristicItem
          class="mb-2"
          icon="mdi-power"
          :title="$t('Status')"
        >
          <template #value>
            <VChip
              :color="online ? 'green' : 'red'"
              rounded="pill"
              density="comfortable"
              prepend-icon="mdi-circle"
              :text="online ? $t('Online') : $t('Offline')"
            />
          </template>
        </DeviceCardCharacteristicItem>
        <DeviceCardCharacteristicItem
          v-if="authState"
          class="mb-2"
          icon="mdi-shield-key"
          :title="$t('Access')"
        >
          <template #value>
            <DeviceAuthChip :state="authState" />
          </template>
        </DeviceCardCharacteristicItem>
        <DeviceCardCharacteristicItem
          v-if="device.fw_ver"
          class="mb-2"
          icon="mdi-chip"
          :title="$t('Firmware')"
        >
          <template #value>
            {{ device.fw_ver }}
          </template>
        </DeviceCardCharacteristicItem>
        <DeviceCardCharacteristicItem
          v-if="memoryUsage"
          icon="mdi-memory"
          :title="$t('Memory')"
        >
          <template #value>
            <div class="d-flex align-center justify-between">
              <VProgressLinear
                :color="memoryColor"
                :model-value="memoryUsage.toFixed(2)"
              />
              <div class="text-subtitle-2 ml-4 font-weight-bold opacity-50">
                {{ memoryUsage.toFixed(2) }}%
              </div>
            </div>
          </template>
        </DeviceCardCharacteristicItem>
        <VBtn
          class="mt-4"
          density="comfortable"
          rounded="pill"
          color="success"
          variant="tonal"
          :text="$t('Locate')"
          prepend-icon="mdi-map-marker"
          @click="locateDevice"
        />
      </VCardText>
    </VCard>

    <VCard class="mt-4">
      <template #title>
        {{ $t('Location') }}
      </template>
      <VCardText>
        <template v-if="device.location">
          <div class="text-subtitle-1 font-weight-medium">
            {{ device.location.name }}
          </div>
          <div
            v-if="device.location.description"
            class="text-body-2 text-medium-emphasis mb-2"
          >
            {{ device.location.description }}
          </div>
          <LocationPreview
            class="mt-2"
            :location="device.location"
            :height="180"
          />
          <div class="d-flex ga-2 mt-3 flex-wrap">
            <VBtn
              size="small"
              variant="tonal"
              prepend-icon="mdi-map-marker"
              :text="$t('Change location')"
              @click="showLocationModal = true"
            />
            <VBtn
              size="small"
              variant="text"
              color="error"
              prepend-icon="mdi-map-marker-off"
              :text="$t('Remove location')"
              :loading="locationLoading"
              @click="assignLocation(null)"
            />
          </div>
        </template>
        <VEmptyState
          v-else
          class="text-center border-md border-dashed rounded-lg"
        >
          <template #text>
            {{ $t('Location provides order and expands the possibilities of interaction between device') }}
          </template>
          <template #actions>
            <VBtn
              color="primary"
              variant="flat"
              prepend-icon="mdi-map-marker"
              :text="$t('Assign location')"
              @click="showLocationModal = true"
            />
          </template>
        </VEmptyState>
      </VCardText>
    </VCard>

    <LocationAssignModal
      v-model="showLocationModal"
      :location-id="device.location_id"
      :loading="locationLoading"
      @confirm="assignLocation"
    />
  </VSheet>
</template>

<style scoped>
</style>
