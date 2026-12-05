<script>
export default {
  name: 'DeviceAuthChip',
  props: {
    state: {
      type: String,
      default: null
    }
  },
  computed: {
    view() {
      switch (this.state) {
        case 'ok':
          return {color: 'green', text: this.$t('Token verified')}
        case 'none':
          return {color: 'orange', text: this.$t('No token protection')}
        case 'required':
          return {color: 'red', text: this.$t('Token required')}
        case 'offline':
          return {color: 'grey', text: this.$t('Offline')}
        default:
          return null
      }
    }
  }
}
</script>

<template>
  <VChip
    v-if="view"
    :color="view.color"
    density="compact"
    rounded="pill"
    :text="view.text"
  />
</template>
