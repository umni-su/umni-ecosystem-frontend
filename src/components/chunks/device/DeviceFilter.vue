<script>
export default {
  name: 'DeviceFilter',
  props: {
    modelValue: {
      type: Object,
      required: true
    },
    locations: {
      type: Array,
      default: () => []
    },
    plugins: {
      type: Array,
      default: () => []
    },
    shown: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    }
  },
  emits: ['update:modelValue'],
  computed: {
    locationId: {
      get() {
        return this.modelValue?.location_id ?? null
      },
      set(value) {
        this.update('location_id', value ?? null)
      }
    },
    status: {
      get() {
        return this.modelValue?.status || 'all'
      },
      set(value) {
        this.update('status', value || 'all')
      }
    },
    pluginId: {
      get() {
        return this.modelValue?.plugin_id ?? null
      },
      set(value) {
        this.update('plugin_id', value ?? null)
      }
    },
    locationItems() {
      return [
        {title: this.$t('No location'), value: 0},
        ...this.locations.map(location => ({
          title: location.name,
          value: location.id
        }))
      ]
    },
    pluginItems() {
      return this.plugins.map(plugin => ({
        title: plugin.title,
        value: plugin.id
      }))
    },
    hasFilters() {
      return this.locationId !== null || this.status !== 'all' || this.pluginId !== null
    }
  },
  methods: {
    update(key, value) {
      this.$emit('update:modelValue', {
        ...this.modelValue,
        [key]: value
      })
    },
    reset() {
      this.$emit('update:modelValue', {
        location_id: null,
        status: 'all',
        plugin_id: null
      })
    }
  }
}
</script>

<template>
  <VCard
    variant="flat"
  >
    <VCardText>
      <VRow>
        <VCol
          cols="12"
          md="4"
        >
          <div class="filter-caption">{{ $t('Location') }}</div>
          <VSelect
            v-model="locationId"
            :items="locationItems"
            item-title="title"
            item-value="value"
            :placeholder="$t('All')"
            prepend-inner-icon="mdi-map-marker"
            clearable
          />
        </VCol>
        <VCol
          cols="12"
          md="4"
        >
          <div class="filter-caption">{{ $t('Integration') }}</div>
          <VSelect
            v-model="pluginId"
            :items="pluginItems"
            item-title="title"
            item-value="value"
            :placeholder="$t('All')"
            prepend-inner-icon="mdi-puzzle"
            clearable
          />
        </VCol>
        <VCol
          cols="12"
          md="4"
        >
          <div class="filter-caption">{{ $t('Status') }}</div>
          <VBtnToggle
            v-model="status"
            mandatory
            divided
            density="comfortable"
            variant="outlined"
            color="primary"
            class="w-100"
          >
            <VBtn
              value="all"
              class="flex-grow-1"
              prepend-icon="mdi-apps"
              :text="$t('All')"
            />
            <VBtn
              value="online"
              class="flex-grow-1"
              prepend-icon="mdi-eye"
              :text="$t('Online')"
            />
            <VBtn
              value="offline"
              class="flex-grow-1"
              prepend-icon="mdi-eye-off"
              :text="$t('Offline')"
            />
          </VBtnToggle>
        </VCol>
      </VRow>
      <div class="d-flex align-center justify-space-between mt-1">
        <span class="text-caption text-medium-emphasis">
          {{ $t('Shown {shown} of {total}', {shown, total}) }}
        </span>
        <VBtn
          v-if="hasFilters"
          size="small"
          variant="text"
          color="default"
          prepend-icon="mdi-filter-remove-outline"
          :text="$t('Reset filters')"
          @click="reset"
        />
      </div>
    </VCardText>
  </VCard>
</template>

<style scoped>
.device-filter {
  background: rgba(var(--v-theme-primary), 0.04);
}

.filter-caption {
  margin-bottom: 4px;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), 0.6);
}
</style>
