<script>
export default {
  name: 'RuleVariablesHint',
  computed: {
    groups() {
      return [
        {
          title: this.$t('General'),
          items: [
            '{{ rule.name }}',
            '{{ rule.id }}',
            '{{ execution.id }}',
            '{{ trigger.key }}',
            '{{ trigger.value }}',
            '{{ trigger.entity_id }}'
          ]
        },
        {
          title: this.$t('Sensor / device'),
          items: [
            '{{ sensor.name }}',
            '{{ sensor.value }}',
            '{{ sensor.unit }}',
            '{{ sensor.identifier }}',
            '{{ sensor.device.name }}',
            '{{ device.name }}',
            '{{ device.title }}',
            '{{ device.external_id }}',
            '{{ device.online }}'
          ]
        },
        {
          title: this.$t('Camera / event'),
          items: [
            '{{ event.id }}',
            '{{ event.url }}',
            '{{ event.start }}',
            '{{ event.end }}',
            '{{ event.duration }}',
            '{{ camera.id }}',
            '{{ camera.name }}',
            '{{ camera.ip }}',
            '{{ camera.online }}',
            '{{ area.id }}',
            '{{ area.name }}'
          ]
        }
      ]
    }
  }
}
</script>

<template>
  <VSheet class="pa-2 mt-2 rounded border text-caption">
    <div class="font-weight-medium mb-1">
      {{ $t('Supported variables') }}
    </div>
    <div
      v-for="group in groups"
      :key="group.title"
      class="mb-1"
    >
      <span class="opacity-70">{{ group.title }}: </span>
      <code
        v-for="item in group.items"
        :key="item"
        class="mr-2"
      >{{ item }}</code>
    </div>
    <div class="opacity-70">
      {{ $t('Variables depend on the trigger: sensor and device variables are available for sensor triggers; camera and event variables for motion and camera actions.') }}
    </div>
  </VSheet>
</template>

<style scoped>
code {
  font-size: 0.75rem;
  opacity: 0.9;
}
</style>
