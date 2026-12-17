<script>
import CameraItem from '../../chunks/camera/CameraItem.vue'
import CameraForm from '../../chunks/camera/CameraForm.vue'
import SidebarPanel from '../../chunks/SidebarPanel.vue'

export default {
  name: 'CamerasPage',
  components: {
    SidebarPanel,
    CameraForm,
    CameraItem
  },
  data() {
    return {
      open: false,
      model: {
        active: true,
        pre_roll_seconds: 1,
        post_roll_seconds: 5,
        detection_interval: 1
      },
      streams: {},
      streamsTimer: null
    }
  },
  computed: {
    cameras() {
      return this.$store.getters['getCameras']
    },
    storages() {
      return this.$store.getters['getStorages'].filter((storage) => {
        if (!storage.capabilities || storage.capabilities.length === 0) {
          return true
        }
        return storage.capabilities.includes('stream')
      })
    }
  },
  async created() {
    this.$store.commit('setTitle', this.$t('Cameras'))
    await this.getCameras()
    await this.loadStreams()
    this.streamsTimer = setInterval(this.loadStreams, 5000)
  },
  beforeUnmount() {
    if (this.streamsTimer) {
      clearInterval(this.streamsTimer)
      this.streamsTimer = null
    }
  },
  methods: {
    openModal() {
      this.open = !this.open
    },
    async getCameras() {
      await this.$store.dispatch('getCameras')
    },
    async loadStreams() {
      try {
        const list = await this.$store.dispatch('getCameraStreams')
        const map = {}
        for (const item of list) {
          map[item.camera_id] = item
        }
        this.streams = map
      } catch (e) {
        // Диагностика не должна ломать список камер
      }
    },
    onCameraSave() {
      this.open = false
      this.model = {
        active: true,
        pre_roll_seconds: 1,
        post_roll_seconds: 5,
        detection_interval: 1
      }
      this.getCameras()
      this.loadStreams()
    }
  }
}
</script>

<template>
  <VContainer
    class="pa-0"
    fluid
  >
    <VRow no-gutters>
      <VCol v-if="storages.length === 0">
        <VEmptyState>
          <template #headline>{{ $t('There are no storages') }}</template>
          <template #title>{{ $t('You should add at least one storage') }}</template>
          <template #media>
            <VIcon
              icon="mdi-database"
              size="200"
            />
          </template>
          <template #actions>
            <VBtn
              color="primary"
              prepend-icon="mdi-plus"
              :text="$t('Add')"
              :to="{name: 'storages'}"
            />
          </template>

        </VEmptyState>
      </VCol>
      <VCol v-if="storages.length>0">
        <VCard
          variant="text"
        >
          <template #append>
            <VBtn
              density="comfortable"
              variant="plain"
              icon="mdi-reload"
              color="default"
              class="mr-2"
              @click="getCameras(); loadStreams()"
            />
            <VBtn
              density="comfortable"
              variant="plain"
              :icon="!open?'mdi-plus' : 'mdi-chevron-left'"
              color="default"
              @click="openModal()"
            />
          </template>
          <VCardText class="pa-0">
            <VContainer fluid>
              <VRow v-if="cameras.length > 0">
                <CameraItem
                  v-for="camera in cameras"
                  :key="camera.id"
                  :camera="camera"
                  :stream="streams[camera.id]"
                />
              </VRow>
              <VEmptyState
                v-else
                class="py-12"
              >
                <template #headline>{{ $t('No cameras yet') }}</template>
                <template #title>{{ $t('Add your first camera to start monitoring') }}</template>
                <template #media>
                  <VIcon
                    icon="mdi-cctv"
                    size="200"
                  />
                </template>
                <template #actions>
                  <VBtn
                    color="primary"
                    prepend-icon="mdi-plus"
                    :text="$t('Add camera')"
                    @click="openModal()"
                  />
                </template>
              </VEmptyState>
            </VContainer>
          </VCardText>
        </VCard>
        <SidebarPanel v-model="open">
          <CameraForm
            :camera-model="model"
            @on-camera-save="onCameraSave"
          />
        </SidebarPanel>
      </VCol>
    </VRow>
  </VContainer>
</template>

<style scoped>

</style>
