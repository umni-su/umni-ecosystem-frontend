<template>
  <VSheet
    v-if="src"
    class="video-container"
  >
    <video
      ref="videoPlayer"
      controls
      playsinline
      @error="handleError"
    >
      Your browser does not support HTML5 video.
    </video>
    <div
      v-if="loading || externalLoading"
      class="video-loading d-flex align-center justify-center"
    >
      <VProgressCircular
        indeterminate
        color="primary"
        size="48"
      />
    </div>
    <div
      v-if="error"
      class="error"
    >
      {{ error }}
    </div>
  </VSheet>
  <VSkeletonLoader
    v-else
    height="500"
  />
</template>

<script>
import moment from 'moment'

export default {
  name: 'CameraVideoPlayer',
  props: {
    event: {
      type: Object,
      required: true
    },
    src: {
      type: String,
      required: true
    },
    externalLoading: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      player: null,
      loading: false,
      error: null,
      loadedSrc: null,
      bound: false
    }
  },
  watch: {
    src: {
      immediate: false,
      handler(newSrc) {
        if (newSrc && newSrc !== this.loadedSrc) {
          this.$nextTick(() => this.loadSource(newSrc))
        }
      }
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.bindPlayer()
      this.loadSource(this.src)
    })
  },
  beforeUnmount() {
    if (this.player) {
      this.player.removeEventListener('timeupdate', this.onTimeUpdate)
      this.player.removeEventListener('canplay', this.onCanPlay)
    }
  },
  methods: {
    bindPlayer() {
      if (this.bound || !this.$refs.videoPlayer) return
      this.player = this.$refs.videoPlayer
      this.player.addEventListener('timeupdate', this.onTimeUpdate)
      this.player.addEventListener('canplay', this.onCanPlay)
      this.bound = true
    },
    onCanPlay() {
      this.loading = false
    },
    onTimeUpdate() {
      if (this.externalLoading) return
      if (!this.player || !this.event?.start) return
      const seconds = Math.floor(this.player.currentTime)
      const date = moment(this.event.start).add(seconds, 'seconds').toDate()
      this.$store.commit('updatePlayback', {seconds, date})
    },
    loadSource(src) {
      if (!src) return
      if (!this.player) this.bindPlayer()
      if (!this.player || this.loadedSrc === src) return
      this.loadedSrc = src
      this.error = null
      this.loading = true
      try {
        this.player.pause()
        this.player.src = src
        this.player.load()
        const playPromise = this.player.play()
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(e => {
            console.log('Autoplay prevented:', e)
          })
        }
      } catch (err) {
        this.loading = false
        console.error('Error loading video:', err)
        this.error = err?.response?.data?.detail || 'Failed to load video'
      }
    },
    handleError() {
      this.loading = false
      this.error = 'Video playback error'
    }
  }
}
</script>

<style scoped>
.video-container {
  position: relative;
  max-width: 100%;
}

video {
  width: 100%;
  max-height: 80vh;
  background: #000;
}

.video-loading {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  pointer-events: none;
}

.error {
  color: #ff4444;
  padding: 10px;
  margin-top: 10px;
  background: #ffeeee;
}
</style>
