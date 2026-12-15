<script>
import ModalDialog from '../ModalDialog.vue'
import LocationPreview from './LocationPreview.vue'

export default {
  name: 'LocationAssignModal',
  components: {LocationPreview, ModalDialog},
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    locationId: {
      type: Number,
      default: null
    },
    loading: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'confirm'],
  data() {
    return {
      selected: null
    }
  },
  computed: {
    locations() {
      return this.$store.getters['locations/getLocations']
    }
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(value) {
        if (value) {
          this.selected = this.locationId
          this.loadLocations()
        }
      }
    }
  },
  methods: {
    async loadLocations() {
      await this.$store.dispatch('locations/getLocations').catch(() => {
      })
    },
    close() {
      this.$emit('update:modelValue', false)
    },
    confirm() {
      this.$emit('confirm', this.selected)
    }
  }
}
</script>

<template>
  <ModalDialog
    :model-value="modelValue"
    :title="$t('Assign location')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <VSheet
      v-if="!locations.length"
      class="text-center py-4"
    >
      <div class="mb-4">{{ $t('No locations yet') }}</div>
      <VBtn
        :to="{name: 'location', params: {id: null}}"
        prepend-icon="mdi-plus"
        :text="$t('Add location')"
        @click="close"
      />
    </VSheet>
    <VSheet
      v-else
      class="locations-list"
    >
      <VRadioGroup
        v-model="selected"
        hide-details
      >
        <VCard
          v-for="location in locations"
          :key="location.id"
          variant="text"
          border="md"
          class="mb-2 pa-2 fill-height border-dashed"
          :color="selected === location.id ? 'primary' : undefined"
          @click="selected = location.id"
        >
          <div class="d-flex align-center">
            <VRadio
              :value="location.id"
              density="compact"
              class="flex-grow-0"
              @click.stop
            />
            <div class="flex-grow-1 text-truncate">
              <div class="font-weight-medium">{{ location.name }}</div>
              <div
                v-if="location.description"
                class="text-caption text-medium-emphasis text-truncate"
              >
                {{ location.description }}
              </div>
            </div>
          </div>
          <LocationPreview
            class="mt-2"
            :location="location"
            :height="110"
            @click.stop
          />
        </VCard>
        <VCard
          class="pa-2"
          variant="outlined"
          :color="selected === null ? 'primary' : undefined"
          @click="selected = null"
        >
          <div class="d-flex align-center">
            <VRadio
              :value="null"
              density="compact"
              class="flex-grow-0"
              @click.stop
            />
            <span>{{ $t('No location') }}</span>
          </div>
        </VCard>
      </VRadioGroup>
    </VSheet>
    <template #actions>
      <VBtn
        variant="text"
        color="default"
        :text="$t('Cancel')"
        @click="close"
      />
      <VSpacer/>
      <VBtn
        :text="$t('Assign')"
        :disabled="loading || !locations.length"
        :loading="loading"
        prepend-icon="mdi-check"
        @click="confirm"
      />
    </template>
  </ModalDialog>
</template>

<style scoped>
.locations-list {
  max-height: 55vh;
  overflow-y: auto;
}
</style>
