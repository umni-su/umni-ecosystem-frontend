<script>
import PluginCardItem from '../../../chunks/plugins/PluginCardItem.vue'

export default {
  name: 'PluginsSettings',
  components: {PluginCardItem},
  computed: {
    plugins() {
      return this.$store.getters['plugins/getPlugins']
    }
  },
  async created() {
    await this.getPlugins()
  },
  methods: {
    async getPlugins() {
      await this.$store.dispatch('plugins/getPlugins')
    }
  }
}
</script>

<template>
  <VSheet>
    <VSheet v-if="plugins">
      <VContainer class="pa-0">
        <VRow>
          <VCol
            v-for="(plugin, index) in plugins"
            :key="index"
            cols="12"
            md="4"
            sm="6"
          >
            <PluginCardItem
              :plugin="plugin"
            />
          </VCol>
        </VRow>
      </VContainer>
    </VSheet>
  </VSheet>
</template>

<style scoped>

</style>