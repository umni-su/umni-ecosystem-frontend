<script>
import CameraRecordDot from '../../chunks/camera/CameraRecordDot.vue'
import CameraForm from '../../chunks/camera/CameraForm.vue'
import SidebarPanel from '../../chunks/SidebarPanel.vue'
import CameraRootArea from '../../chunks/camera/CameraRootArea.vue'
import CameraMetricsChart from '../../chunks/camera/CameraMetricsChart.vue'

export default {
  name: 'CameraPage',
  components: {CameraMetricsChart, CameraRootArea, SidebarPanel, CameraForm, CameraRecordDot},
  props: {
    id: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      hideDrawings: true,
      alert: false,
      camera: null,
      playing: false,
      url: null,
      src: null,
      open: true,
      openMotions: false,
      streamInfo: null,
      streamTimer: null,
      metrics: [],
      metricsMinutes: 10,
      metricsLoading: false
    }
  },

  computed: {
    token() {
      return this.$store.getters['getToken']
    },
    lastMessage() {
      return this.$store.getters['getWsLastMessage']
    },
    title() {
      return this.camera?.id ? this.$t('Edit camera') : this.$t('Add camera')
    },
    tracker() {
      return this.$store.getters['getTracker']
    },
    streamLive() {
      return !!this.streamInfo?.has_live_frame
    }
  },
  watch: {
    async id() {
      if (typeof this.id === 'number') {
        this.pause()
        await this.getCamera()
        await Promise.all([this.loadStreamInfo(), this.loadMetrics()])
        await this.play()
      }
    },
    metricsMinutes() {
      this.loadMetrics()
    },
    lastMessage: {
      deep: true,
      handler(newVal) {
        if (newVal.camera_id === this.camera?.id) {
          switch (newVal.topic) {
          case 'detection.start':
            this.alert = true
            break
          case 'detection.end':
            this.alert = false
            break
          }
        }
      }
    }
  },
  async mounted() {
    await this.getCamera()
    await Promise.all([this.loadStreamInfo(), this.loadMetrics()])
    this.streamTimer = setInterval(() => {
      this.loadStreamInfo()
      this.loadMetrics()
    }, 3000)
    this.playing = true
  },
  beforeUnmount() {
    if (this.$refs.stream) {
      this.$refs.stream.stop()
    }
    if (this.streamTimer) {
      clearInterval(this.streamTimer)
      this.streamTimer = null
    }
    window.stop()
  },
  methods: {
    async loadStreamInfo() {
      try {
        const list = await this.$store.dispatch('getCameraStreams')
        this.streamInfo = list.find((item) => item.camera_id === this.id) || null
      } catch (e) {
        // ignore diagnostics errors
      }
    },
    async loadMetrics() {
      this.metricsLoading = true
      try {
        this.metrics = await this.$store.dispatch('getCameraMetricsHistory', {
          id: this.id,
          minutes: this.metricsMinutes
        })
      } catch (e) {
        // ignore diagnostics errors
      } finally {
        this.metricsLoading = false
      }
    },
    async play() {
      await this.$refs.stream.start()
      this.playing = true
    },
    pause() {
      this.playing = false
      this.$refs.stream.stop()
    },
    async getCamera() {
      this.camera = await this.$store.dispatch('getCamera', this.id)
      this.$store.commit('setTitle', this.camera.name)
    },
    openModal() {
      this.open = !this.open
    }
  }
}
</script>

<template>
  <VSheet
    v-if="camera"
    class="ma-auto pa-4 video-wrapper position-relative fill-height"
    color="default"
    width="100%"
  >
    <VSheet
      :color="alert ? 'error' : 'grey-lighten-2'"
      class="border-lg overflow-hidden position-relative mx-auto d-flex align-center justify-center"
    >
      <VSheet
        height="600"
        class="overflow position-absolute"
        :style="`background-image:url(${$refs.stream?.src});`"
      />
      <CameraRootArea
        ref="stream"
        :hide-drawings="hideDrawings"
        :camera="camera"
      />
    </VSheet>

    <VSheet
      class="actions text-center pa-2"
    >
      <CameraRecordDot
        :camera="camera"
        class="mr-2"
      />

      <template v-if="streamInfo">
        <VChip
          size="small"
          class="mr-2"
          :color="streamLive ? 'success' : 'error'"
          variant="tonal"
        >
          <VIcon
            start
            size="14"
            :icon="streamLive ? 'mdi-video' : 'mdi-video-off'"
          />
          {{ streamLive ? `${Number(streamInfo.fps || 0).toFixed(1)} fps` : $t('No signal') }}
        </VChip>
        <VChip
          v-if="streamInfo.width && streamInfo.height"
          size="small"
          class="mr-2"
          variant="tonal"
        >
          {{ streamInfo.width }}×{{ streamInfo.height }}
          <template v-if="streamInfo.video_codec">
            · {{ streamInfo.video_codec }}
          </template>
        </VChip>
        <VChip
          v-if="streamInfo.detection_ms_avg > 0"
          size="small"
          class="mr-2"
          variant="tonal"
        >
          <VIcon
            start
            size="14"
            icon="mdi-motion-sensor"
          />
          {{ Number(streamInfo.detection_ms_avg).toFixed(1) }} ms
          <template v-if="streamInfo.analytics_source">
            · {{ streamInfo.analytics_source }}
          </template>
        </VChip>
        <VChip
          v-if="streamInfo.viewers > 0"
          size="small"
          class="mr-2"
          variant="tonal"
        >
          <VIcon
            start
            size="14"
            icon="mdi-account-group"
          />
          {{ streamInfo.viewers }}
        </VChip>
        <VChip
          v-if="streamInfo.recording"
          size="small"
          class="mr-2"
          color="error"
          variant="tonal"
        >
          <VIcon
            start
            size="14"
            icon="mdi-record-circle"
          />
          REC{{ streamInfo.recording_copy ? ' · copy' : '' }}
        </VChip>
      </template>

      <VBtn
        :icon="!hideDrawings ? 'mdi-texture-box' : 'mdi-texture'"
        :color="!hideDrawings ? 'orange' : 'secondary'"
        variant="tonal"
        density="comfortable"
        class="mr-2"
        @click="hideDrawings = !hideDrawings"
      />
      <VBtn
        v-if="!playing"
        icon="mdi-play"
        color="orange"
        variant="tonal"
        density="comfortable"
        class="mr-2"
        @click="play()"
      />
      <VBtn
        v-else
        icon="mdi-pause"
        color="secondary"
        variant="tonal"
        density="comfortable"
        class="mr-2"
        @click="pause()"
      />
      <VBtn
        icon="mdi-folder-play"
        color="purple"
        variant="tonal"
        density="comfortable"
        class="mr-2"
        @click="$router.push({name:'camera-events',params:{id:camera.id}})"
      />
      <VBtn
        :icon="open? 'mdi-cog':'mdi-cog-play'"
        :color="open ?'primary':'secondary'"
        density="comfortable"
        variant="tonal"
        class="mr-2"
        :text="$t('Settings')"
        @click="openModal"
      />
    </VSheet>
    <CameraMetricsChart
      v-model:minutes="metricsMinutes"
      :points="metrics"
      :loading="metricsLoading"
      class="mt-2"
    />
    <SidebarPanel
      v-model="open"
      :title="title"
      :camera-model="camera"
    >
      <CameraForm
        :camera-model="camera"
        @on-show-areas="hideDrawings = !$event"
      />
    </SidebarPanel>
  </VSheet>
</template>

<style lang="scss" scoped>
.overflow {
  background-repeat: no-repeat;
  background-size: cover;
  z-index: 0;
  top: -10px;
  left: -10px;
  right: -10px;
  bottom: -10px;
  filter: blur(10px);
  opacity: 0.7;
  background-color: rgba(0, 0, 0, 0.7);
}

.video {
  position: relative;
  z-index: 10
}
</style>