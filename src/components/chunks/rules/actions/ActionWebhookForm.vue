<script>
export default {
  name: 'ActionWebhookForm',
  props: {
    modelValue: {
      type: Object,
      default: () => ({})
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      variablesHint: '{{ rule.name }}, {{ trigger.value }}, {{ event.url }}'
    }
  },
  methods: {
    isUrl(v) {
      const re = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&/=]*)/
      return re.test(v || '')
    }
  }
}
</script>

<template>
  <VSheet>
    <VTextField
      v-model="modelValue.url"
      prepend-inner-icon="mdi-link"
      :rules="[isUrl]"
      :label="$t('Webhook URL')"
    />
    <VRow class="mt-2">
      <VCol
        cols="12"
        md="6"
      >
        <VSelect
          v-model="modelValue.method"
          :items="['POST', 'GET', 'PUT', 'PATCH', 'DELETE']"
          :label="$t('Method')"
        />
      </VCol>
      <VCol
        cols="12"
        md="6"
      >
        <VSelect
          v-model="modelValue.body_mode"
          :items="[
            {title: $t('Universal payload'), value: 'envelope'},
            {title: $t('Custom template'), value: 'template'}
          ]"
          item-title="title"
          item-value="value"
          :label="$t('Payload')"
        />
      </VCol>
    </VRow>
    <VTextarea
      v-if="modelValue.body_mode === 'template'"
      v-model="modelValue.body"
      class="mt-2"
      rows="4"
      :label="$t('Body template')"
      :hint="$t('Variables') + ': ' + variablesHint"
      persistent-hint
    />
    <VRow class="mt-2">
      <VCol
        cols="12"
        md="6"
      >
        <VTextField
          v-model="modelValue.secret"
          type="password"
          prepend-inner-icon="mdi-key"
          :label="$t('HMAC secret (optional)')"
        />
      </VCol>
      <VCol
        cols="6"
        md="3"
      >
        <VTextField
          v-model.number="modelValue.timeout"
          type="number"
          min="1"
          max="60"
          :label="$t('Timeout, s')"
        />
      </VCol>
      <VCol
        cols="6"
        md="3"
      >
        <VTextField
          v-model.number="modelValue.retries"
          type="number"
          min="0"
          max="5"
          :label="$t('Retries')"
        />
      </VCol>
    </VRow>
  </VSheet>
</template>
