<script>
import axios from 'axios'

export default {
  name: 'DashboardImageWidget',
  props: {
    data: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      imageUrl: null,
      objectUrl: null,
      loading: false,
      failed: false,
      timer: null
    }
  },
  computed: {
    refreshMs() {
      return Math.max(Number(this.data?.refresh_ms || 10000), 2000)
    }
  },
  mounted() {
    this.loadImage()
    this.restartTimer()
    document.addEventListener('visibilitychange', this.onVisibilityChange)
  },
  unmounted() {
    this.stopTimer()
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
    this.releaseImage()
  },
  watch: {
    'data.url'() {
      this.loadImage()
    },
    'data.width'() {
      this.loadImage()
    },
    refreshMs() {
      this.restartTimer()
    }
  },
  methods: {
    restartTimer() {
      this.stopTimer()
      this.timer = setInterval(() => this.loadImage(), this.refreshMs)
    },
    stopTimer() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    onVisibilityChange() {
      if (!document.hidden) {
        this.loadImage()
      }
    },
    releaseImage() {
      if (this.objectUrl) {
        URL.revokeObjectURL(this.objectUrl)
        this.objectUrl = null
      }
    },
    async loadImage() {
      const url = this.data?.url
      if (!url || this.loading || document.hidden) {
        return
      }
      this.loading = true
      try {
        const res = await axios.get(url, {
          params: {
            width: this.data?.width || 320,
            t: Date.now()
          },
          responseType: 'blob'
        })
        this.releaseImage()
        this.objectUrl = URL.createObjectURL(res.data)
        this.imageUrl = this.objectUrl
        this.failed = false
      } catch (e) {
        this.failed = true
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<template>
  <div class="dash-image">
    <img
      v-if="imageUrl"
      :src="imageUrl"
      class="dash-image__img"
      alt=""
    >
    <div v-else class="dash-image__placeholder">
      <VProgressCircular
        v-if="loading"
        indeterminate
        size="24"
        width="2"
      />
      <VIcon
        v-else
        :icon="failed ? 'mdi-cctv-off' : 'mdi-cctv'"
        size="32"
        class="opacity-40"
      />
    </div>
    <div
      v-if="data?.camera_name || data?.online === false"
      class="dash-image__overlay"
    >
      <span>{{ data?.camera_name }}</span>
      <VChip
        v-if="data?.online === false"
        size="x-small"
        color="error"
        variant="flat"
      >
        {{ $t('Offline') }}
      </VChip>
    </div>
  </div>
</template>

<style scoped>
.dash-image {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: rgba(128, 128, 128, 0.12);
}

.dash-image__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.dash-image__placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dash-image__overlay {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 18px 10px 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: #fff;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.55));
}
</style>
