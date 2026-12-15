<script>
import NotificationToField from './NotificationToField.vue'

export default {
  name: 'NotificationContentForm',
  components: {NotificationToField},
  props: {
    modelValue: {
      type: Object,
      default: {}
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      message: {},
      variablesHint: '{{ rule.name }}, {{ sensor.value }}, {{ event.url }}'
    }
  },
  created() {
    this.message = this.modelValue
  },
  watch: {
    modelValue(value) {
      this.message = value
    },
    message: {
      deep: true,
      handler(value) {
        this.$emit('update:model-value', value)
      }
    }
  }
}
</script>

<template>
  <VSheet>
    <NotificationToField
      v-model="message.to"
      class="mb-4"
    />
    <VTextField
      v-model="message.subject"
      class="mb-4"
      :label="$t('Subject')"
    />
    <VTextarea
      v-model="message.message"
      class="mb-4"
      :label="$t('Message')"
      :hint="$t('Variables') + ': ' + variablesHint"
      persistent-hint
    />
    <VSelect
      v-model="message.attach"
      class="mt-4"
      :items="[
        {title: $t('Auto: screenshot + links'), value: 'auto'},
        {title: $t('Links only'), value: 'link'},
        {title: $t('Attach files'), value: 'file'},
        {title: $t('Without media'), value: 'none'}
      ]"
      item-title="title"
      item-value="value"
      :label="$t('Event attachments')"
    />
  </VSheet>
</template>
