<script>
import RulesEditor from '../../chunks/rules/RulesEditor.vue'
import RuleGroups from '../../chunks/rules/RuleGroups.vue'
import SidebarPanel from '../../chunks/SidebarPanel.vue'
import NotFound from '../../chunks/NotFound.vue'
import RuleExecutionHistory from '../../chunks/rules/RuleExecutionHistory.vue'
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'RulePage',
  components: {RuleExecutionHistory, NotFound, SidebarPanel, RuleGroups, RulesEditor},
  props: {
    id: Number
  },
  async created() {
    await this.getRule()
  },
  data() {
    return {
      open: true,
      notFound: false,
      message: null,
      historyOpen: false,
      historyRefresh: 0
    }
  },
  watch: {
    async id() {
      await this.getRule()
    },
    wsMessage: {
      deep: true,
      handler(newVal) {
        if (newVal && newVal.topic === 'rule.executed') {
          if (newVal.rule_id === this.rule.id) {
            this.message = newVal
            this.historyRefresh += 1
          }
        }
        return null
      }
    },
    message: {
      deep: true,
      handler(newVal) {
        if (newVal && newVal.hasOwnProperty('edges')) {
          this.$store.commit('setEdges', newVal.edges)
        }
      }
    }
  },
  computed: {
    rule() {
      return this.$store.getters['getCurrentRule']
    },
    wsMessage() {
      return this.$store.getters['getWsLastMessage']
    }
  },
  mounted() {
    this.$store.commit('setFullWidth', true)
  },
  unmounted() {
    this.$store.commit('setFullWidth', false)
  },
  methods: {
    async getRule() {
      const ok = await this.$store.dispatch('getRule', this.id).catch(e => {
        this.notFound = true
      })
      if (ok) {
        this.$store.commit('setTitle', this.$t('Rule: {name}', {name: this.rule.name}))
        this.notFound = false
      }
    },
    async updateRule() {
      const ok = await this.$store.dispatch('updateRule', {
        id: this.id,
        nodes: this.$store.state.nodes,
        edges: this.$store.state.edges
      })
      if (ok) {
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
      }
    },
    onDragStart() {
      if (this.$vuetify.display.mobile) {
        setTimeout(() => {
          this.open = false
        }, 100)
      }
    },
    async onNodeAdd() {
      await this.updateRule()
    },
    async executeRule() {
      const result = await this.$store.dispatch('executeRule', this.id)
      const ok = result?.outcomes?.every?.(item => item.ok) ?? true
      this.historyRefresh += 1
      this.$store.commit(
        'addNotification',
        ok
          ? createSuccessNotification(this.$t('Rule tested'))
          : createErrorNotification(this.$t('Rule test has errors'))
      )
    },
    async toggleEnabled(enabled) {
      const res = await this.$store.dispatch('updateRuleMeta', {
        id: this.id,
        enabled
      })
      if (res) {
        this.$store.commit('setActiveRule', {...this.rule, ...res})
      }
    }
  }
}
</script>

<template>
  <VCard
    v-if="rule && !notFound"
    class="position-relative fill-height"
  >
    <VCardText class="fill-height pt-10">
      <VSheet class="actions d-flex">
        <VBtn
          v-tooltip="$t('Execution history')"
          icon="mdi-history"
          density="comfortable"
          color="default"
          variant="text"
          @click="historyOpen = true"
        />
        <VBtn
          :icon="open ? 'mdi-menu-close':'mdi-menu-open'"
          density="comfortable"
          color="default"
          variant="text"
          @click="open = !open"
        />
      </VSheet>
      <RulesEditor
        v-model="rule"
        @on-node-add="onNodeAdd"
      />
      <SidebarPanel
        v-model="open"
        :title="$t('Rules elements')"
      >
        <template #prepend>
          <VSwitch
            :model-value="rule.enabled"
            color="success"
            density="compact"
            hide-details
            class="mr-2"
            @update:model-value="toggleEnabled"
          />
          <VBtn
            variant="text"
            density="comfortable"
            icon="mdi-play"
            :title="$t('Test rule')"
            @click="executeRule"
          />
        </template>
        <template #default>
          <RuleGroups
            @on-drag-start="onDragStart"
          />
          <VSheet class="position-absolute bottom-0 left-0 right-0 pa-2">
            <VBtn
              variant="tonal"
              block
              size="large"
              :text="$t('Save')"
              prepend-icon="mdi-content-save"
              @click="updateRule"
            />
          </VSheet>
        </template>
      </SidebarPanel>
      <RuleExecutionHistory
        v-model="historyOpen"
        :rule-id="id"
        :refresh-token="historyRefresh"
      />
    </VCardText>
  </VCard>
  <NotFound v-else-if="notFound"/>
</template>

<style scoped>
.actions {
  position: absolute;
  top: 0;
  right: 0;
}
</style>

<style scoped>

</style>