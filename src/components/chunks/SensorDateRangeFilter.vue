<script>
import DateRangePicker from './DateRangePicker.vue'

export default {
  name: 'SensorDateRangeFilter',
  components: {DateRangePicker},
  props: {
    modelValue: {
      type: Array,
      default: () => [null, null]
    }
  },
  emits: ['update:model-value'],
  computed: {
    range: {
      get() {
        return this.modelValue ?? [null, null]
      },
      set(value) {
        this.$emit('update:model-value', value, {shifted: false})
      }
    }
  },
  methods: {
    shiftRange(direction) {
      const start = this.$moment(this.range[0])
      const end = this.$moment(this.range[1])
      if (!start.isValid() || !end.isValid()) return
      const span = Math.max(end.valueOf() - start.valueOf(), 60 * 60 * 1000)
      const delta = direction * span
      const nextRange = [
        start.add(delta, 'milliseconds').format('YYYY-MM-DD HH:mm'),
        end.add(delta, 'milliseconds').format('YYYY-MM-DD HH:mm')
      ]
      // shifted=true: это пролистывание внутри выбранного пресета,
      // а не ручной выбор дат — активный пресет сохраняется.
      this.$emit('update:model-value', nextRange, {shifted: true})
      // После обновления диапазона родитель перерисовывает тулбар —
      // возвращаем фокус на нажатую стрелку, чтобы можно было листать дальше.
      const refName = direction < 0 ? 'prevBtn' : 'nextBtn'
      this.$nextTick(() => {
        const target = this.$refs[refName]
        const el = target?.$el ?? target
        if (el && typeof el.focus === 'function') {
          el.focus({preventScroll: true})
        }
      })
    }
  }
}
</script>

<template>
  <VSheet class="d-inline-flex align-center ga-1">
    <VBtn
      ref="prevBtn"
      icon="mdi-chevron-left"
      density="comfortable"
      color="default"
      variant="text"
      @click="shiftRange(-1)"
    />

    <DateRangePicker
      v-model="range"
    />

    <VBtn
      ref="nextBtn"
      icon="mdi-chevron-right"
      density="comfortable"
      color="default"
      variant="text"
      @click="shiftRange(1)"
    />
  </VSheet>
</template>
