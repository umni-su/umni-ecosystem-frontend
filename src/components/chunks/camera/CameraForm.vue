<script>
import CameraProtocolSelect from './CameraProtocolSelect.vue'
import CameraDeleteAfterSelect from './CameraDeleteAfterSelect.vue'
import CameraRecordDurationSelect from './CameraRecordDurationSelect.vue'
import StorageSelect from '../storage/StorageSelect.vue'
import {createManyNotifications, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'
import CameraRecordModeSelect from './CameraRecordModeSelect.vue'
import CameraAreas from './CameraAreas.vue'
import LocationPreview from '../location/LocationPreview.vue'
import LocationAssignModal from '../location/LocationAssignModal.vue'

export default {
  name: 'CameraForm',
  components: {
    LocationAssignModal,
    LocationPreview,
    CameraAreas,
    CameraRecordModeSelect,
    StorageSelect,
    CameraRecordDurationSelect,
    CameraDeleteAfterSelect,
    CameraProtocolSelect
  },
  props: {
    cameraModel: {
      type: Object,
      required: true
    }
  },
  emits: ['on-camera-save', 'on-show-areas'],
  data() {
    return {
      tab: 'connection',
      editCredentials: false,
      asLink: false,
      auth: false,
      link: null,
      model: null,
      showDrawings: false,
      areasLoaded: false,
      showLocationModal: false
    }
  },
  computed: {
    tracker() {
      return this.$store.getters['getTracker']
    },
    locations() {
      return this.$store.getters['locations/getLocations']
    },
    selectedLocation() {
      if (!this.model?.location_id) {
        return null
      }
      return this.locations.find(location => location.id === this.model.location_id) || null
    },
    tabs() {
      return [
        {
          name: this.$t('Connection'),
          key: 'connection',
          icon: 'mdi-connection'
        },
        {
          name: this.$t('Detection'),
          key: 'detection',
          icon: 'mdi-motion-sensor'
        }
      ]
    },
    disabled() {
      return this.model?.storage_id === undefined
          || this.model?.name?.length === undefined
          || this.model?.protocol?.length === undefined
          || this.model?.port === undefined
          || this.model?.ip?.length === undefined
    },
    loading() {
      return this.$store.getters['isLoading']
    },
    modelHasCredentials() {
      return this.model.id !== null && (this.cameraModel?.has_credentials)
    }

  },
  watch: {
    tab() {
      this.showDrawings = this.tab === 'detection'
      this.$emit('on-show-areas', this.showDrawings)
    },
    auth() {
      this.editCredentials = !this.modelHasCredentials
    },
    cameraModel: {
      deep: true,
      handler(newValue) {
        this.init()
      }
    }
  },
  mounted() {
    document.addEventListener('on-redraw', e => {
      this.areasLoaded = true
    })
    if (!this.areasLoaded && this.tracker !== null) {
      this.areasLoaded = true
    }
    console.log('CameraForm Component mounted')
  },
  unmounted() {
    //this.$store.commit('destroyTracker')
    //console.log('ImageClickTracker was destroyed')
  },
  created() {
    this.init()
    this.loadLocations()
  },
  methods: {
    init() {
      this.model = this.cameraModel
      if (this.model.pre_roll_seconds === undefined) {
        this.model.pre_roll_seconds = 1
      }
      if (this.model.post_roll_seconds === undefined) {
        this.model.post_roll_seconds = 5
      }
      if (this.model.detection_interval === undefined) {
        this.model.detection_interval = 1
      }
      if (this.modelHasCredentials) {
        this.auth = true
      }
      this.open = this.modelValue
    },
    async loadLocations() {
      await this.$store.dispatch('locations/getLocations').catch(() => {})
    },
    assignLocation(locationId) {
      if (!this.model) {
        return
      }
      this.model.location_id = locationId
      this.showLocationModal = false
    },
    toggleView() {
      this.asLink = !this.asLink
      this.link = null
    },
    async saveCamera() {
      const method = this.model.id ? 'updateCamera' : 'addCamera'
      if (method === 'addCamera') {
        this.model.change_credentials = true
      } else {

        this.model.change_credentials = this.editCredentials
      }
      const res = await this.$store.dispatch(method, this.model).catch(e => {
        this.$store.commit('addNotification', createManyNotifications('error', e.response.data.error))
      })
      if (res) {
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
        this.$emit('on-camera-save', this.cameraModel)
      }
    },
    resetRecordValues() {
      this.model.record_mode = null
      this.model.record_duration = null
    },
    updateLink() {
      const ipReg = /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}|[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+/
      if (this.model?.protocol) {
        this.link = `${this.model.protocol.toLowerCase()}://`
        if (this.auth && this.model?.username && this.model?.password) {
          this.link += `${this.model.username}:${this.model.password}@`
        }
        if (this.model?.ip && ipReg.test(this.model.ip)) {
          this.link += `${this.model.ip.toLowerCase()}`
          if (this.model?.port) {
            this.link += `:${this.model.port}`
            if (this.model?.primary) {
              this.link += `/${this.model.primary.toLowerCase()}`
            }
          }
        }
      }
    }
  }
}
</script>

<template>
  <VSheet>
    <VTabs
      v-model="tab"
      align-tabs="center"
      grow
    >
      <VTab
        v-for="t in tabs"
        :key="t"
        rounded="0"
        :value="t.key"
        :text="t.name"
        :prepend-icon="t.icon"
      />
    </VTabs>
    <VTabsWindow
      v-model="tab"
      class="py-4"
    >
      <VTabsWindowItem value="connection">
        <VSheet>
          <VSheet
            v-if="link"
            class="mb-2"
          >
            <VCode class="d-block mb-4">
              {{ link }}
            </VCode>
          </VSheet>
          <VTextField
            v-model="model.name"
            :label="$t('Name')"
          />
          <StorageSelect
            v-model="model.storage_id"
            class="mt-4"
          />
          <VSheet class="mt-4 mb-4">
            <div class="d-flex justify-space-between align-center mb-2">
              <div class="text-subtitle-2">{{ $t('Location') }}</div>
              <VBtn
                v-if="selectedLocation"
                size="small"
                variant="text"
                color="error"
                prepend-icon="mdi-map-marker-off"
                :text="$t('Remove location')"
                @click="assignLocation(null)"
              />
            </div>
            <template v-if="selectedLocation">
              <div class="text-body-2 font-weight-medium">{{ selectedLocation.name }}</div>
              <div
                v-if="selectedLocation.description"
                class="text-caption text-medium-emphasis mb-2"
              >
                {{ selectedLocation.description }}
              </div>
              <LocationPreview
                class="mb-2"
                :location="selectedLocation"
                :height="140"
              />
              <VBtn
                size="small"
                variant="tonal"
                prepend-icon="mdi-map-marker"
                :text="$t('Change location')"
                @click="showLocationModal = true"
              />
            </template>
            <VSheet
              v-else
              class="d-flex align-center justify-space-between pa-3 border-md border-dashed rounded-lg"
            >
              <span class="text-body-2 text-medium-emphasis">{{ $t('No location') }}</span>
              <VBtn
                size="small"
                prepend-icon="mdi-map-marker"
                :text="$t('Assign location')"
                @click="showLocationModal = true"
              />
            </VSheet>
          </VSheet>
          <VTextField
            v-if="asLink"
            v-model="link"
            :label="$t('Link')"
          />
          <VSheet v-else>
            <CameraProtocolSelect
              v-model="model.protocol"
              class="mt-4"
            />
            <VTextField
              v-model="model.ip"
              :label="$t('IP address')"
              class="mt-4"
            />
            <VTextField
              v-model.number="model.port"
              :label="$t('Port')"
              class="mt-4"
            />
            <VTextField
              v-model="model.primary"
              :label="$t('Primary stream')"
              class="mt-4"
            />
            <VTextField
              v-model="model.secondary"
              :label="$t('Secondary stream')"
              class="mt-4"
            />
            <VSwitch
              v-model="model.active"
              :label="$t('Active')"
            />
            <VSwitch
              v-model="model.alerts"
              :label="$t('Alerts')"
            />
            <VSwitch
              v-model="auth"
              :label="$t('Authentication')"
            />
            <VSwitch
              v-if="modelHasCredentials && auth"
              v-model="editCredentials"
              :label="$t('Change credentials')"
            />
            <VTextField
              v-if="auth"
              v-model="model.username"
              :disabled="modelHasCredentials && !editCredentials"
              clearable
              :label="$t('Username')"
            />
            <VTextField
              v-if="auth"
              v-model="model.password"
              :disabled="modelHasCredentials && !editCredentials"
              clearable
              class="mt-4"
              :label="$t('Password')"
              type="password"
            />
          </VSheet>
          <VSwitch
            v-model="model.record"
            :label="$t('Record')"
            :true-value="true"
            :false-value="false"
            @update:model-value="resetRecordValues"
          />
          <CameraRecordModeSelect
            v-if="model.record"
            v-model.number="model.record_mode"
            class="mb-4"
          />
          <CameraRecordDurationSelect
            v-if="[1,2].indexOf(model.record_mode) > -1"
            v-model="model.record_duration"
          />
          <VSheet
            v-if="model.record && [3,4].indexOf(model.record_mode) > -1"
            class="mt-4"
          >
            <div class="text-subtitle-2 mb-2">{{ $t('Detection and clip buffers') }}</div>
            <VTextField
              v-model.number="model.pre_roll_seconds"
              type="number"
              min="0"
              max="30"
              :label="$t('Pre-roll, sec')"
              :hint="$t('Pre-roll starts from the nearest camera keyframe')"
              persistent-hint
            />
            <VTextField
              v-model.number="model.post_roll_seconds"
              type="number"
              min="0"
              max="120"
              class="mt-4"
              :label="$t('Post-roll, sec')"
              :hint="$t('Recording continues for this time after motion ends')"
              persistent-hint
            />
            <VTextField
              v-model.number="model.detection_interval"
              type="number"
              min="0.2"
              max="30"
              step="0.1"
              class="mt-4"
              :label="$t('Detection interval, sec')"
            />
          </VSheet>
          <CameraDeleteAfterSelect
            v-if="model.record"
            v-model="model.delete_after"
            class="mt-4"
          />
          <VSheet class="py-4">
            <VBtn
              :loading="loading"
              :disabled="loading || disabled"
              :text="$t('Save')"
              prepend-icon="mdi-content-save"
              @click="saveCamera"
            />
            <!--            <VBtn-->
            <!--              color="default"-->
            <!--              class="mr-4"-->
            <!--              :prepend-icon="asLink ? 'mdi-text-box' : 'mdi-link'"-->
            <!--              :text="asLink ? $t('Form mode') : $t('Link mode')"-->
            <!--              @click="toggleView"-->
            <!--            />-->
          </VSheet>
        </VSheet>
      </VTabsWindowItem>
      <VTabsWindowItem
        v-if="model.id && areasLoaded"
        value="detection"
      >
        <CameraAreas :camera="model"/>
      </VTabsWindowItem>
    </VTabsWindow>
    <LocationAssignModal
      v-model="showLocationModal"
      :location-id="model?.location_id || null"
      @confirm="assignLocation"
    />
  </VSheet>
</template>

<style scoped>

</style>