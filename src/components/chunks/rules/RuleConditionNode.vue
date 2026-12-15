<template>
  <RuleNodeWrapper
    :title="flow.el.title"
    :icon="flow.el.icon"
    @on-edit-node="opened=true"
  >
    <template #handle>
      <!-- Source handles (выход): справа и снизу -->
      <Handle
        id="output-true"
        class="handler bg-success"
        type="source"
        position="right"
        :connectable="true"
        :style="{ top: '20%', backgroundColor: 'green' }"
      />
      <Handle
        id="output-false"
        class="handler bg-error"
        type="source"
        position="right"
        :connectable="true"
        :style="{ top: '80%', backgroundColor: 'red' }"
      />
      <Handle
        id="output-true-bottom"
        class="handler bg-success"
        type="source"
        position="bottom"
        :connectable="true"
        :style="{ left: '30%', backgroundColor: 'green' }"
      />
      <Handle
        id="output-false-bottom"
        class="handler bg-error"
        type="source"
        position="bottom"
        :connectable="true"
        :style="{ left: '70%', backgroundColor: 'red' }"
      />
      <!-- Target handles (вход): слева и снизу -->
      <Handle
        id="input"
        class="handler bg-purple"
        type="target"
        position="left"
        :connectable="true"
        :style="{ backgroundColor: 'purple' }"
      />
      <Handle
        id="input-bottom"
        class="handler bg-purple"
        type="target"
        position="bottom"
        :connectable="true"
        :style="{ left: '50%', backgroundColor: 'purple' }"
      />
    </template>

    <VSheet class="text-center">
      <VChip
        v-if="conditions.length > 0"
        class="my-1"
        color="primary"
        variant="tonal"
        size="small"
      >
        {{ $t('{n} conditions', {n: conditions.length}) }}
      </VChip>
    </VSheet>

    <ModalDialog
      v-model="opened"
      :title="$t('Condition')"
      :subtitle="`#${flow.el.key}`"
    >
      <RuleConditionItems
        v-model="items"
        @update:model-value="onUpdateConditions"
      />
    </ModalDialog>
  </RuleNodeWrapper>

</template>

<script>
import RuleNodeWrapper from './RuleNodeWrapper.vue'
import {Handle} from '@vue-flow/core'
import ModalDialog from '../ModalDialog.vue'
import RuleConditionItems from './RuleConditionItems.vue'

export default {
  name: 'RuleConditionNode',
  components: {
    RuleConditionItems,
    ModalDialog,
    Handle,
    RuleNodeWrapper
  },
  props: {
    data: {
      type: Object,
      required: true
    }
  },
  computed: {
    selectedNode() {
      return this.$store.getters['getSelectedNode']
    },
    options() {
      return this.data.options
    },
    conditions() {
      return this.options?.conditions ?? []
    },
    flow() {
      return this.data.flow
    }
  },
  mounted() {
    this.items = this.conditions
  },
  methods: {
    onUpdateConditions(items) {
      this.$store.commit('updateNodeData', {
        id: this.selectedNode.id,
        data: {
          ...this.data,
          ...{
            options: {
              conditions: items
            }
          }
        }
      })
    }
  },
  data() {
    return {
      items: [],
      opened: false,
      index: 0
    }
  }
}
</script>

<style>
</style>