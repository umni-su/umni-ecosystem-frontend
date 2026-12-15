<script>
import LocationPreview from '../../../../chunks/location/LocationPreview.vue'
import ConfirmationDialog from '../../../../chunks/ConfirmationDialog.vue'
import {createWarningNotification} from '../../../../../js/helpers/notificationHelper.js'

export default {
  name: 'LocationsList',
  components: {ConfirmationDialog, LocationPreview},
  computed: {
    locations() {
      return this.$store.getters['locations/getLocations']
    }
  },
  async mounted() {
    await this.getLocations()
  },
  methods: {
    async getLocations() {
      await this.$store.dispatch('locations/getLocations')
    },
    editLocation(location) {
      this.$router.push({name: 'location', params: {id: location.id}})
    },
    async deleteLocation(location) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete location'),
        message: this.$t('Devices and cameras linked to this location will be unassigned'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (ok) {
        if (await this.$store.dispatch('locations/deleteLocation', location.id)) {
          this.$store.commit('addNotification', createWarningNotification(this.$t('Deleted')))
        }
      }
    },
    hasCoords(location) {
      return location.lat !== null && location.lat !== undefined
          && location.long !== null && location.long !== undefined
    }
  }
}
</script>

<template>
  <VSheet>
    <VEmptyState
      v-if="!locations.length"
      class="text-center"
    >
      <template #headline>{{ $t('No locations yet') }}</template>
      <template #text>{{
        $t('Location provides order and expands the possibilities of interaction between device')
      }}
      </template>
      <template #media>
        <VIcon
          icon="mdi-map-marker"
          size="120"
        />
      </template>
      <template #actions>
        <VBtn
          prepend-icon="mdi-plus"
          :text="$t('Add location')"
          :to="{name: 'location', params: {id: null}}"
        />
      </template>
    </VEmptyState>
    <VRow v-else>
      <VCol
        v-for="location in locations"
        :key="location.id"
        cols="12"
        md="6"
      >
        <VCard
          variant="text"
          border="md"
          class="fill-height border-dashed"
        >
          <LocationPreview
            :location="location"
            :height="180"
          />
          <VCardText>
            <div class="text-h6">{{ location.name }}</div>
            <div
              v-if="location.description"
              class="text-body-2 text-medium-emphasis mt-1"
            >
              {{ location.description }}
            </div>
            <div
              v-if="hasCoords(location)"
              class="text-caption text-medium-emphasis mt-2"
            >
              {{ location.lat }}, {{ location.long }}
            </div>
          </VCardText>
          <VCardActions>
            <VBtn
              variant="tonal"
              prepend-icon="mdi-pencil"
              :text="$t('Edit')"
              @click="editLocation(location)"
            />
            <VSpacer/>
            <VBtn
              variant="text"
              color="error"
              icon="mdi-trash-can"
              @click="deleteLocation(location)"
            />
          </VCardActions>
        </VCard>
      </VCol>
    </VRow>
    <ConfirmationDialog ref="conf"/>
  </VSheet>
</template>

<style scoped>
</style>
