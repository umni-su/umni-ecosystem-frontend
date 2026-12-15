<script>
import AvailabilitySelect from '../AvailabilitySelect.vue'
import OperatorSelect from '../OperatorSelect.vue'

export default {
  name: 'RuleConditionGroupAction',
  components: {OperatorSelect, AvailabilitySelect},
  props: {
    condition: {
      type: Object,
      required: true
    },
    modelValue: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      value: {}
    }
  },
  emits: ['update:model-value'],
  created() {
    this.value = {...(this.modelValue || {})}
    if (this.group === 'state' && typeof this.value.recording !== 'boolean') {
      this.value.recording = true
    }
  },
  mounted() {
    this.$emit('update:model-value', this.value)
  },
  watch: {
    value: {
      deep: true,
      handler() {
        this.$emit('update:model-value', this.value)
      }
    },
    modelValue: {
      deep: true,
      handler(newValue) {
        if (newValue && newValue !== this.value) {
          const next = {...newValue}
          if (this.group === 'state' && typeof next.recording !== 'boolean') {
            next.recording = true
          }
          this.value = next
        }
      }
    }
  },
  computed: {
    group() {
      return this.condition.group
    }
  }
}
</script>

<template>
  <VSheet>
    <VSheet v-if="group === 'availability'">
      <AvailabilitySelect v-model.number="value.state"/>
    </VSheet>
    <VContainer
      v-if="group === 'is'"
      class="pa-0"
    >
      <VRow>
        <VCol
          cols="12"
          :md="value.operator !== null ? 6 : 12"
        >
          <OperatorSelect v-model="value.operator"/>
        </VCol>
        <VCol
          v-if="value.operator"
          cols="12"
          md="6"
        >
          <VTextField
            v-model.number="value.value"
            :label="$t('Value')"
          />
        </VCol>
      </VRow>
    </VContainer>
    <VSheet v-if="group === 'state'">
      <VSwitch
        v-model="value.recording"
        color="primary"
        :label="$t('Recording in progress')"
        hide-details
      />
    </VSheet>
  </VSheet>
</template>

<style scoped>

</style>
