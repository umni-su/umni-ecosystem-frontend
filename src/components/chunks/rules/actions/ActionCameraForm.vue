<script>
export default {
  name: 'ActionCameraForm',
  props: {
    modelValue: {
      type: Object,
      default: () => ({cameras: [], operations: []})
    }
  },
  emits: ['update:model-value'],
  data() {
    return {
      opItems: [
        {title: this.$t('Screenshot'), value: 'screenshot'},
        {title: this.$t('Record clip'), value: 'record'}
      ]
    }
  },
  computed: {
    cameras() {
      return this.$store.getters['getCameras'] || []
    },
    operations() {
      if (!Array.isArray(this.modelValue.operations)) {
        this.modelValue.operations = []
      }
      return this.modelValue.operations
    }
  },
  async created() {
    if (this.cameras.length === 0) {
      await this.$store.dispatch('getCameras')
    }
  },
  methods: {
    addOperation() {
      this.operations.push({op: 'screenshot', duration: 10})
      this.$emit('update:model-value', {...this.modelValue, operations: this.operations})
    },
    removeOperation(index) {
      this.operations.splice(index, 1)
      this.$emit('update:model-value', {...this.modelValue, operations: this.operations})
    }
  }
}
</script>

<template>
  <VSheet>
    <VSelect
      v-model="modelValue.cameras"
      :items="cameras"
      item-title="name"
      item-value="id"
      :label="$t('Cameras')"
      multiple
      chips
      closable-chips
    />
    <VSheet
      v-for="(op, index) in operations"
      :key="index"
      class="mt-3 pa-3 rounded border"
    >
      <VRow align="center">
        <VCol
          cols="12"
          md="6"
        >
          <VSelect
            v-model="op.op"
            :items="opItems"
            item-title="title"
            item-value="value"
            :label="$t('Operation')"
          />
        </VCol>
        <VCol
          v-if="op.op === 'record'"
          cols="8"
          md="4"
        >
          <VTextField
            v-model.number="op.duration"
            type="number"
            min="1"
            max="3600"
            :label="$t('Duration, s')"
          />
        </VCol>
        <VCol
          cols="4"
          md="2"
          class="text-right"
        >
          <VBtn
            icon="mdi-delete-outline"
            color="error"
            variant="text"
            density="comfortable"
            @click="removeOperation(index)"
          />
        </VCol>
      </VRow>
    </VSheet>
    <VBtn
      class="mt-3"
      prepend-icon="mdi-plus"
      variant="tonal"
      :text="$t('Add camera action')"
      @click="addOperation"
    />
  </VSheet>
</template>
