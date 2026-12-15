<script>
import LocationMap from '../../../../chunks/location/LocationMap.vue'
import ConfirmationDialog from '../../../../chunks/ConfirmationDialog.vue'
import {
  createErrorNotification,
  createSuccessNotification,
  createWarningNotification
} from '../../../../../js/helpers/notificationHelper.js'

export default {
  name: 'LocationForm',
  components: {ConfirmationDialog, LocationMap},
  props: {
    id: {
      type: Number,
      default: null
    }
  },
  data() {
    return {
      model: null,
      cover: null,
      coverUrl: null,
      src: null,
      locating: false
    }
  },
  computed: {
    hasId() {
      return this.id > 0
    },
    loading() {
      return this.$store.getters['isLoading']
    },
    title() {
      return this.hasId ? this.$t('Edit location') : this.$t('Add location')
    },
    canSave() {
      return !!this.model?.name?.trim()
    },
    previewSrc() {
      return this.coverUrl || this.src
    }
  },
  watch: {
    async id() {
      await this.init()
    }
  },
  async created() {
    await this.init()
  },
  beforeUnmount() {
    this.resetCover()
  },
  methods: {
    empty() {
      return {
        name: '',
        description: '',
        lat: null,
        long: null,
        photo: null
      }
    },
    async init() {
      this.resetCover()
      this.src = null
      if (this.hasId) {
        const location = await this.$store.dispatch('locations/getLocation', this.id)
        this.model = location ? {...location} : this.empty()
        if (this.model.photo) {
          this.src = await this.$store.dispatch('locations/getLocationCover', {
            id: this.model.id,
            width: 640
          }).catch(() => null)
        }
      } else {
        this.model = this.empty()
      }
    },
    resetCover(revoke = true) {
      if (revoke && this.coverUrl) {
        URL.revokeObjectURL(this.coverUrl)
      }
      this.cover = null
      this.coverUrl = null
    },
    onPhotoSelected(e) {
      const file = e.target.files?.[0]
      if (!file) {
        return
      }
      if (this.coverUrl) {
        URL.revokeObjectURL(this.coverUrl)
      }
      this.cover = file
      this.coverUrl = URL.createObjectURL(file)
      e.target.value = ''
    },
    detectLocation() {
      if (!navigator.geolocation) {
        this.$store.commit('addNotification', createErrorNotification(
          this.$t('Could not determine location')
        ))
        return
      }
      this.locating = true
      navigator.geolocation.getCurrentPosition(
        position => {
          this.model.lat = Number(position.coords.latitude.toFixed(6))
          this.model.long = Number(position.coords.longitude.toFixed(6))
          this.locating = false
        },
        () => {
          this.locating = false
          this.$store.commit('addNotification', createErrorNotification(
            this.$t('Could not determine location')
          ))
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      )
    },
    coord(value) {
      if (value === null || value === undefined || value === '') {
        return null
      }
      const num = Number(value)
      return Number.isFinite(num) ? num : null
    },
    async save() {
      if (!this.canSave) {
        return
      }
      const payload = {
        name: this.model.name.trim(),
        description: this.model.description || null,
        lat: this.coord(this.model.lat),
        long: this.coord(this.model.long)
      }
      try {
        let saved
        if (this.hasId) {
          saved = await this.$store.dispatch('locations/updateLocation', {...payload, id: this.id})
        } else {
          saved = await this.$store.dispatch('locations/createLocation', payload)
        }
        if (saved && this.cover) {
          saved = await this.$store.dispatch('locations/uploadLocationCover', {
            id: saved.id,
            cover: this.cover
          })
        }
        if (saved) {
          this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
          this.$router.push({name: 'locations'})
        }
      } catch (e) {
        this.$store.commit('addNotification', createErrorNotification(
          e?.response?.data?.detail || this.$t('Error')
        ))
      }
    },
    async deleteLocation() {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete location'),
        message: this.$t('Devices and cameras linked to this location will be unassigned'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (ok) {
        try {
          if (await this.$store.dispatch('locations/deleteLocation', this.id)) {
            this.$store.commit('addNotification', createWarningNotification(this.$t('Deleted')))
            this.$router.push({name: 'locations'})
          }
        } catch (e) {
          this.$store.commit('addNotification', createErrorNotification(
            e?.response?.data?.detail || this.$t('Error')
          ))
        }
      }
    }
  }
}
</script>

<template>
  <VSheet v-if="model">
    <div class="d-flex align-center ga-2 mb-4">
      <VBtn
        icon="mdi-arrow-left"
        variant="plain"
        color="default"
        density="comfortable"
        @click="$router.push({name: 'locations'})"
      />
      <div class="text-h6">{{ title }}</div>
    </div>
    <VForm>
      <VTextField
        v-model="model.name"
        class="mb-4"
        :label="$t('Name')"
      />
      <VTextarea
        v-model="model.description"
        class="mb-4"
        rows="2"
        :label="$t('Description')"
      />
      <div class="d-flex justify-space-between align-center mb-2">
        <div class="text-subtitle-2">{{ $t('Location on map') }}</div>
        <VBtn
          size="small"
          variant="tonal"
          prepend-icon="mdi-crosshairs-gps"
          :loading="locating"
          :text="$t('Detect my location')"
          @click="detectLocation"
        />
      </div>
      <div class="mb-4 overflow-hidden rounded-lg">
        <LocationMap
          v-model:lat="model.lat"
          v-model:long="model.long"
          editable
          :height="280"
        />
      </div>
      <VRow>
        <VCol
          cols="12"
          sm="6"
        >
          <VTextField
            v-model.number="model.lat"
            type="number"
            step="0.000001"
            :label="$t('Latitude')"
          />
        </VCol>
        <VCol
          cols="12"
          sm="6"
        >
          <VTextField
            v-model.number="model.long"
            type="number"
            step="0.000001"
            :label="$t('Longitude')"
          />
        </VCol>
      </VRow>
      <div class="text-subtitle-2 mb-2 mt-4">{{ $t('Photo') }}</div>
      <input
        ref="photo"
        type="file"
        class="d-none"
        accept="image/*"
        @change="onPhotoSelected"
      >
      <VSheet class="d-flex align-center ga-2 mb-3">
        <VBtn
          variant="tonal"
          prepend-icon="mdi-camera"
          :text="$t('Upload photo')"
          @click="$refs.photo.click()"
        />
        <span
          v-if="cover"
          class="text-body-2 text-medium-emphasis text-truncate"
        >
          {{ cover.name }}
        </span>
        <span
          v-else-if="model.photo"
          class="text-body-2 text-medium-emphasis"
        >
          {{ $t('Photo uploaded') }}
        </span>
      </VSheet>
      <VSheet
        v-if="previewSrc"
        class="mb-4"
      >
        <VImg
          :src="previewSrc"
          height="200"
          cover
          class="rounded-lg"
        />
      </VSheet>
      <div class="d-flex ga-2">
        <VBtn
          :text="$t('Save')"
          :disabled="loading || !canSave"
          :loading="loading"
          prepend-icon="mdi-content-save"
          @click="save"
        />
        <VBtn
          v-if="hasId"
          variant="tonal"
          color="error"
          :disabled="loading"
          prepend-icon="mdi-trash-can"
          :text="$t('Delete')"
          @click="deleteLocation"
        />
      </div>
    </VForm>
    <ConfirmationDialog ref="conf" />
  </VSheet>
</template>

<style scoped>
</style>
