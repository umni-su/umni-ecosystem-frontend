<script>
export default {
  name: 'AlarmToggleWidget',
  computed: {
    alarmState() {
      return this.$store.getters['getAlarmState']
    },
    isArmed() {
      return !!this.alarmState?.armed
    },
    isTriggered() {
      return !!this.alarmState?.triggered
    }
  },
  methods: {
    async onToggle() {
      if (this.isArmed) {
        await this.$store.dispatch('disarmAlarm')
      } else {
        await this.$store.dispatch('armAlarm')
      }
    },
    async resetAlarm() {
      await this.$store.dispatch('resetAlarm')
    }
  }
}
</script>

<template>
  <VSheet class="d-flex align-center ga-2">
    <VBtn
      v-tooltip="isTriggered ? $t('Alarm triggered') : (isArmed ? $t('Disarm alarm') : $t('Arm alarm'))"
      size="large"
      variant="tonal"
      :color="isTriggered ? 'red' : (isArmed ? 'warning' : 'default')"
      :icon="isTriggered ? 'mdi-alarm-light' : 'mdi-shield-check'"
      @click="onToggle"
    />
    <VBtn
      v-if="isTriggered"
      v-tooltip="$t('Reset alarm')"
      size="large"
      variant="tonal"
      color="error"
      icon="mdi-alarm-off"
      @click="resetAlarm"
    />
  </VSheet>
</template>

<style scoped>

</style>
