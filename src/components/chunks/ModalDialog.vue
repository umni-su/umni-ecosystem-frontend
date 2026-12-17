<script>
export default {
  name: 'ModalDialog',
  props: {
    title: {
      type: String,
      default: null
    },
    subtitle: {
      type: String,
      default: null
    },
    modelValue: {
      type: Boolean,
      default: false
    },
    width: {
      type: [String, Number],
      default: 600
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      open: false
    }
  },
  watch: {
    modelValue() {
      this.open = this.modelValue
    },
    open() {
      this.$emit('update:model-value', this.open)
    }
  },
  created() {
    this.open = this.modelValue
  }
}
</script>

<template>
  <VDialog
    v-model="open"
    persistent
    :width="width"
  >
    <VCard
      class="d-flex flex-column"
      max-height="85vh"
    >
      <template #title>
        {{ title }}
      </template>
      <template #subtitle>
        {{ subtitle }}
      </template>
      <template #text>
        <div class="modal-scroll">
          <slot />
        </div>
      </template>
      <template
        v-if="$slots.actions"
        #actions
      >
        <slot name="actions" />
      </template>
      <template #append>
        <VBtn
          density="comfortable"
          icon="mdi-close"
          variant="plain"
          color="default"
          @click="open = false"
        />
      </template>
    </VCard>
  </VDialog>
</template>

<style scoped>
.modal-scroll {
  overflow-y: auto;
  max-height: 65vh;
}
</style>
