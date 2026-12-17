<script>
import CameraVideoPlayer from '../../chunks/camera/CameraVideoPlayer.vue'
import CameraTimeline from '../../chunks/camera/CameraTimeline.vue'
import CameraEventsBar from '../../chunks/camera/CameraEventsBar.vue'
import SidebarPanel from '../../chunks/SidebarPanel.vue'
import CameraRecordingPlayback from '../../chunks/camera/CameraRecordingPlayback.vue'
import CameraEventDetails from '../../chunks/camera/CameraEventDetails.vue'
import NotFound from '../../chunks/NotFound.vue'
import {createWarningNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'CameraEventPage',
  components: {
    NotFound,
    CameraEventDetails,
    CameraRecordingPlayback, SidebarPanel, CameraEventsBar, CameraTimeline, CameraVideoPlayer
  },
  props: {
    id: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      asTimeLine: false,
      url: null,
      event: null,
      open: true,
      notFound: false,
      playbackState: 'loading',
      playbackError: null,
      switching: false,
      requestSeq: 0,
      notReadyNotified: false,
      retryAttempt: 0,
      retryMaxAttempts: 20,
      retryDelayMs: 3000,
      retryCountdown: 0,
      retryTimer: null,
      countdownTimer: null
    }
  },
  computed: {
    playback() {
      return this.$store.getters['getPlayback']
    }
  },
  watch: {
    async id() {
      await this.switchEvent()
    }
  },
  async created() {
    await this.init()
  },
  beforeUnmount() {
    this.resetPlayback()
  },
  methods: {
    async init() {
      await this.getEvent()
      await this.getUrl()
      this.$store.commit('setTitle', this.$t('Event {id}', {id: this.id}))
    },
    revokeUrl() {
      if (this.url) {
        URL.revokeObjectURL(this.url)
        this.url = null
      }
    },
    resetPlayback() {
      this.requestSeq += 1
      this.clearRetryTimers()
      this.revokeUrl()
      this.switching = false
      this.playbackState = 'loading'
      this.playbackError = null
      this.notReadyNotified = false
      this.retryAttempt = 0
      this.retryCountdown = 0
    },
    async switchEvent() {
      const seq = ++this.requestSeq
      this.clearRetryTimers()
      this.notFound = false
      this.playbackError = null
      this.notReadyNotified = false
      this.retryAttempt = 0
      this.retryCountdown = 0
      this.switching = true
      try {
        const event = await this.$store.dispatch('getCameraEvent', this.id).catch(e => {
          if (e.response && e.response.status === 404) {
            this.notFound = true
          }
          return null
        })
        if (seq !== this.requestSeq) return
        if (!event) {
          this.event = null
          this.revokeUrl()
          this.playbackState = 'loading'
          return
        }
        this.event = event
        this.$store.commit('setTitle', this.$t('Event {id}', {id: this.id}))
        this.$store.commit('updatePlayback', {
          seconds: 0,
          date: event.start ? new Date(event.start) : new Date()
        })
        // Старое видео остаётся на экране под оверлеем загрузки, пока
        // не готов новый blob — так плеер не мигает скелетоном.
        await this.getUrl({seq})
      } finally {
        if (seq === this.requestSeq) {
          this.switching = false
        }
      }
    },
    clearRetryTimers() {
      if (this.retryTimer) {
        clearTimeout(this.retryTimer)
        this.retryTimer = null
      }
      if (this.countdownTimer) {
        clearInterval(this.countdownTimer)
        this.countdownTimer = null
      }
    },
    async getEvent() {
      this.event = await this.$store.dispatch('getCameraEvent', this.id).catch(e => {
        if (e.response && e.response.status === 404) {
          this.notFound = true
        }
      })
    },
    scheduleRetry() {
      this.clearRetryTimers()
      this.retryCountdown = Math.ceil(this.retryDelayMs / 1000)
      this.countdownTimer = setInterval(() => {
        this.retryCountdown = Math.max(0, this.retryCountdown - 1)
      }, 1000)
      this.retryTimer = setTimeout(() => {
        this.clearRetryTimers()
        this.retryAttempt += 1
        this.getUrl({seq: this.requestSeq})
      }, this.retryDelayMs)
    },
    retryNow() {
      this.clearRetryTimers()
      if (this.playbackState === 'error') {
        this.retryAttempt = 0
        this.notReadyNotified = false
      } else {
        this.retryAttempt += 1
      }
      this.playbackState = 'loading'
      this.playbackError = null
      this.getUrl({seq: this.requestSeq})
    },
    async getUrl({seq = this.requestSeq} = {}) {
      if (!this.event) {
        return
      }
      if (!this.event.recording) {
        this.revokeUrl()
        this.playbackState = 'unavailable'
        return
      }
      this.clearRetryTimers()
      try {
        const blob = await this.$store.dispatch('getEventStream', this.id)
        if (seq !== this.requestSeq) return
        const newUrl = URL.createObjectURL(blob)
        const previousUrl = this.url
        this.url = newUrl
        this.playbackState = 'ready'
        this.playbackError = null
        this.retryAttempt = 0
        this.retryCountdown = 0
        if (previousUrl && previousUrl !== newUrl) {
          // Даём <video> переключить src на новый blob, затем освобождаем старый
          setTimeout(() => URL.revokeObjectURL(previousUrl), 2000)
        }
        // После старта/завершения записи могли обновиться end/duration/path
        await this.getEvent()
      } catch (e) {
        if (seq !== this.requestSeq) return
        const status = e.response && e.response.status
        const retryable = status === 409 || status === 202
        // Не оставляем на экране видео от предыдущего события
        this.revokeUrl()
        if (retryable && this.retryAttempt < this.retryMaxAttempts) {
          if (!this.notReadyNotified) {
            this.notReadyNotified = true
            this.$store.commit('addNotification', createWarningNotification(
              this.$t('Recording is being prepared')
            ))
          }
          this.playbackState = 'not_ready'
          this.scheduleRetry()
        } else {
          this.playbackState = 'error'
          this.playbackError = retryable
            ? this.$t('The recording is taking longer than expected')
            : this.$t('Failed to load recording')
        }
      }
    }
  }
}
</script>

<template>
  <VCard
    v-if="event"
    class="pa-4 position-relative"
    color="default"
  >
    <VSheet
      color="rgba(0,0,0,0.5)"
      class="mode-switcher"
    >
      <VBtn
        density="comfortable"
        :color="!asTimeLine ? 'primary':'white'"
        :variant="!asTimeLine ? 'flat':'text'"
        icon="mdi-image"
        class="mr-2"
        @click="asTimeLine = false"
      />
      <VBtn
        density="comfortable"
        :color="asTimeLine ? 'primary':'white'"
        :variant="asTimeLine ? 'flat':'text'"
        icon="mdi-timeline"
        class="mr-2"
        @click="asTimeLine = true"
      />
      <VBtn
        density="comfortable"
        color="white"
        variant="text"
        icon="mdi-menu"
        @click="open = !open"
      />
    </VSheet>

    <SidebarPanel v-model="open">
      <CameraRecordingPlayback
        v-if="event.recording"
        style="z-index: 10"
        :event="event"
      />
      <CameraEventDetails :event="event"/>
    </SidebarPanel>
    <CameraVideoPlayer
      v-if="url && playbackState === 'ready'"
      :src="url"
      :event="event"
      :external-loading="switching"
    />
    <VSheet
      v-else-if="playbackState === 'not_ready'"
      class="d-flex flex-column align-center justify-center text-center pa-8"
      min-height="560"
    >
      <VProgressCircular
        indeterminate
        color="primary"
        size="56"
      />
      <VIcon
        icon="mdi-filmstrip"
        size="48"
        color="medium-emphasis"
        class="mt-4"
      />
      <div class="text-h6 mt-4">
        {{ $t('Recording is being prepared') }}
      </div>
      <div class="text-body-2 text-medium-emphasis mt-2">
        {{ $t('The recording will be available automatically. Retrying...') }}
      </div>
      <VChip
        class="mt-4"
        color="primary"
        variant="tonal"
      >
        {{ $t('Attempt {current} of {max}', {current: retryAttempt + 1, max: retryMaxAttempts}) }}
        · {{ $t('Retry in {seconds}s', {seconds: retryCountdown}) }}
      </VChip>
      <VBtn
        class="mt-4"
        color="primary"
        variant="tonal"
        prepend-icon="mdi-refresh"
        :text="$t('Retry now')"
        @click="retryNow"
      />
    </VSheet>
    <VSheet
      v-else-if="playbackState === 'error'"
      class="d-flex flex-column align-center justify-center text-center pa-8"
      min-height="560"
    >
      <VIcon
        icon="mdi-alert-circle-outline"
        size="64"
        color="warning"
      />
      <div class="text-h6 mt-4">
        {{ $t('Failed to load recording') }}
      </div>
      <div class="text-body-2 text-medium-emphasis mt-2">
        {{ playbackError }}
      </div>
      <VBtn
        class="mt-4"
        color="primary"
        variant="tonal"
        prepend-icon="mdi-refresh"
        :text="$t('Retry')"
        @click="retryNow"
      />
    </VSheet>
    <VSheet
      v-else-if="playbackState === 'unavailable'"
      class="d-flex flex-column align-center justify-center text-center pa-8"
      min-height="560"
    >
      <VIcon
        icon="mdi-image-outline"
        size="64"
        color="medium-emphasis"
      />
      <div class="text-body-2 text-medium-emphasis mt-4">
        {{ $t('Event has no recording') }}
      </div>
    </VSheet>
    <VSkeletonLoader
      v-else
      height="640"
      width="100%"
    />
    <VSheet
      v-if="event.camera"
      position="relative"
    >
      <CameraTimeline
        v-if="asTimeLine"
        :event="event"
      />
      <CameraEventsBar
        v-else
        :event="event"
      />
    </VSheet>
  </VCard>
  <NotFound v-else-if="!event && notFound"/>
</template>

<style scoped lang="scss">
.mode-switcher {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 10;
}
</style>
