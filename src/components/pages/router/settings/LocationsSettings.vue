<script>
export default {
  name: 'LocationsSettings',
  computed: {
    loading() {
      return this.$store.getters['isLoading']
    }
  }
}
</script>

<template>
  <VCard
    class="mt-3"
    :loading="loading"
    variant="text"
  >
    <template #append>
      <VBtn
        icon="mdi-plus"
        density="comfortable"
        variant="plain"
        color="default"
        @click="$router.push({name: 'location', params: {id: null}})"
      />
    </template>
    <template #title>
      {{ $t('Locations') }}
    </template>
    <template #text>
      <RouterView/>
    </template>
  </VCard>
</template>

<style scoped>
</style>
