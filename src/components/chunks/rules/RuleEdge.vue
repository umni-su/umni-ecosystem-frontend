<script>
import {BaseEdge, EdgeLabelRenderer, getBezierPath} from '@vue-flow/core'

export default {
  name: 'RuleEdge',
  inheritAttrs: false,
  components: {BaseEdge, EdgeLabelRenderer},
  props: {
    id: {
      type: String,
      required: true
    },
    sourceX: Number,
    sourceY: Number,
    targetX: Number,
    targetY: Number,
    sourcePosition: [String, Number],
    targetPosition: [String, Number],
    style: {
      type: [Object, String],
      default: null
    },
    markerEnd: String,
    markerStart: String,
    interactionWidth: Number
  },
  computed: {
    geometry() {
      const [path, labelX, labelY] = getBezierPath({
        sourceX: this.sourceX,
        sourceY: this.sourceY,
        targetX: this.targetX,
        targetY: this.targetY,
        sourcePosition: this.sourcePosition,
        targetPosition: this.targetPosition
      })
      return {path, labelX, labelY}
    }
  },
  methods: {
    deleteEdge() {
      this.$store.commit('removeEdge', this.id)
    }
  }
}
</script>

<template>
  <BaseEdge
    :id="id"
    :path="geometry.path"
    :style="style"
    :marker-end="markerEnd"
    :marker-start="markerStart"
    :interaction-width="interactionWidth || 20"
  />
  <EdgeLabelRenderer>
    <div
      class="rule-edge-delete nodrag nopan"
      :style="{
        transform: `translate(-50%, -50%) translate(${geometry.labelX}px, ${geometry.labelY}px)`
      }"
    >
      <VBtn
        v-tooltip="$t('Delete connection')"
        icon="mdi-close"
        size="x-small"
        color="error"
        variant="tonal"
        density="compact"
        @click.stop="deleteEdge"
        @mousedown.stop
      />
    </div>
  </EdgeLabelRenderer>
</template>

<style>
.rule-edge-delete {
  position: absolute;
  pointer-events: all;
  z-index: 10;
}

.rule-edge-delete .v-btn {
  width: 22px;
  height: 22px;
  min-width: 22px;
}
</style>
