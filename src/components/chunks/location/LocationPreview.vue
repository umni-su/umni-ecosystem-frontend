<script>
import LocationMap from './LocationMap.vue'

export default {
  name: 'LocationPreview',
  components: {LocationMap},
  props: {
    location: {
      type: Object,
      required: true
    },
    height: {
      type: [Number, String],
      default: 180
    }
  },
  data() {
    return {
      src: null,
      loading: false
    }
  },
  computed: {
    hasPhoto() {
      return !!(this.location?.photo)
    },
    hasCoords() {
      const lat = this.location?.lat
      const long = this.location?.long
      return lat !== null && lat !== undefined && long !== null && long !== undefined
    },
    coverKey() {
      return `${this.location?.id}:${this.location?.photo}`
    }
  },
  watch: {
    coverKey() {
      this.loadCover()
    }
  },
  created() {
    this.loadCover()
  },
  methods: {
    async loadCover() {
      this.src = null
      if (!this.location?.id || !this.location?.photo) {
        return
      }
      this.loading = true
      try {
        this.src = await this.$store.dispatch('locations/getLocationCover', {
          id: this.location.id,
          width: 640
        })
      } catch (e) {
        this.src = null
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<template>
  <VSheet
    class="location-preview rounded-lg overflow-hidden border"
    :style="{height: typeof height === 'number' ? height + 'px' : height}"
  >
    <VImg
      v-if="hasPhoto && src"
      class="fill-height"
      :src="src"
      cover
    />
    <VSkeletonLoader
      v-else-if="hasPhoto && loading"
      class="fill-height"
      type="image"
    />
    <LocationMap
      v-else-if="hasCoords"
      :lat="location.lat"
      :long="location.long"
      height="100%"
    />
    <div
      v-else
      class="d-flex flex-column align-center justify-center fill-height text-medium-emphasis"
    >
      <VIcon
        icon="mdi-map-marker-off-outline"
        size="40"
      />
      <span class="text-caption">{{ $t('No coordinates') }}</span>
    </div>
  </VSheet>
</template>

<style scoped>
</style>
