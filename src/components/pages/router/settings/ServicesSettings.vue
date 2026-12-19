<script>
import ServiceItem from '../../../chunks/service/ServiceItem.vue'

export default {
  name: 'ServicesSettings',
  components: {ServiceItem},
  data() {
    return {
      loading: true,
      refreshing: false,
      error: null,
      lastUpdated: null,
      timer: null
    }
  },
  computed: {
    servicesInfo() {
      return this.$store.getters['getServices'] || {ready: false, services: []}
    },
    services() {
      return this.servicesInfo.services || []
    },
    ready() {
      return !!this.servicesInfo.ready
    },
    runningCount() {
      return this.services.filter(service => service.healthy).length
    },
    stoppedCount() {
      return this.services.length - this.runningCount
    }
  },
  async created() {
    await this.refresh(true)
    this.timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.refresh(false)
      }
    }, 5000)
    document.addEventListener('visibilitychange', this.onVisibilityChange)
  },
  beforeUnmount() {
    if (this.timer) {
      clearInterval(this.timer)
    }
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
  },
  methods: {
    errorText(e) {
      return e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Error'
    },
    formatTime(date) {
      return this.$moment(date).format('HH:mm:ss')
    },
    onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        this.refresh(false)
      }
    },
    async refresh(initial = false) {
      if (this.refreshing) return
      this.refreshing = true
      if (initial) {
        this.loading = true
      }
      try {
        await this.$store.dispatch('getServices')
        this.error = null
        this.lastUpdated = new Date()
      } catch (e) {
        this.error = this.errorText(e)
      } finally {
        this.refreshing = false
        if (initial) {
          this.loading = false
        }
      }
    }
  }
}
</script>

<template>
  <VCard class="mt-3">
    <VCardItem>
      <template #title>
        {{ $t('System services') }}
      </template>
      <template #append>
        <div class="d-flex align-center flex-wrap ga-2">
          <VChip v-if="ready" size="small" color="success" variant="tonal">
            {{ $t('Running') }}: {{ runningCount }}
          </VChip>
          <VChip v-if="ready && stoppedCount" size="small" color="error" variant="tonal">
            {{ $t('Stopped') }}: {{ stoppedCount }}
          </VChip>
          <VBtn
            icon="mdi-refresh"
            variant="text"
            size="small"
            :loading="refreshing"
            :disabled="loading"
            :title="$t('Refresh')"
            @click="refresh(false)"
          />
        </div>
      </template>
    </VCardItem>
    <VCardText>
      <div v-if="lastUpdated" class="text-caption text-medium-emphasis mb-3">
        {{ $t('Last updated') }}: {{ formatTime(lastUpdated) }}
      </div>
      <VProgressLinear v-if="loading" indeterminate color="primary" class="mb-3"/>
      <VAlert v-if="error" type="error" variant="tonal" density="compact" class="mb-3">
        {{ error }}
      </VAlert>
      <VAlert
        v-else-if="!ready && !loading"
        type="info"
        variant="tonal"
        density="compact"
        class="mb-3"
      >
        {{ $t('Services are not ready yet') }}
      </VAlert>
      <VAlert
        v-else-if="ready && !services.length"
        type="info"
        variant="tonal"
        density="compact"
        class="mb-3"
      >
        {{ $t('No services available') }}
      </VAlert>
      <VRow v-if="services.length">
        <VCol v-for="service in services" :key="service.name" cols="12" md="6" xl="4">
          <ServiceItem :service="service"/>
        </VCol>
      </VRow>
    </VCardText>
  </VCard>
</template>

<style scoped>
</style>
