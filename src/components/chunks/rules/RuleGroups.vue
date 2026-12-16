<script>
export default {
  name: 'RuleGroups',
  emits: ['on-drag-start', 'on-drag-end'],
  computed: {
    flow() {
      return this.$store.getters['getFlow']
    },
    list() {
      return {
        triggers: {
          label: this.$t('Triggers'),
          items: [
            {
              type: 'trigger',
              title: this.$t('Sensor data'),
              icon: 'mdi-database-import',
              key: 'sensors.changes.state'
            },
            {
              type: 'trigger',
              title: this.$t('State changes'),
              icon: 'mdi-swap-horizontal',
              key: 'devices.changes.state'
            },
            {
              type: 'trigger',
              title: this.$t('Device online'),
              icon: 'mdi-lan-connect',
              key: 'devices.online'
            },
            {
              type: 'trigger',
              title: this.$t('Device offline'),
              icon: 'mdi-lan-disconnect',
              key: 'devices.offline'
            },
            {
              type: 'trigger',
              title: this.$t('Camera online'),
              icon: 'mdi-video',
              key: 'cameras.online'
            },
            {
              type: 'trigger',
              title: this.$t('Camera offline'),
              icon: 'mdi-video-off',
              key: 'cameras.offline'
            },
            {
              type: 'trigger',
              title: this.$t('Camera motion start'),
              icon: 'mdi-motion-sensor',
              key: 'camera.motion.start'
            },
            {
              type: 'trigger',
              title: this.$t('Camera motion end'),
              icon: 'mdi-motion-sensor-off',
              key: 'camera.motion.end'
            },
            {
              type: 'trigger',
              title: this.$t('Storage online'),
              icon: 'mdi-harddisk',
              key: 'storages.online'
            },
            {
              type: 'trigger',
              title: this.$t('Storage offline'),
              icon: 'mdi-harddisk-remove',
              key: 'storages.offline'
            }
          ]
        },
        conditions: {
          label: this.$t('Conditions'),
          items: [
            {
              type: 'start',
              title: this.$t('Start'),
              icon: 'mdi-ray-start',
              key: 'rule.start'
            },
            {
              type: 'end',
              title: this.$t('End'),
              icon: 'mdi-ray-end',
              key: 'rule.end'
            },
            {
              type: 'condition',
              title: this.$t('State'),
              icon: 'mdi-circle-outline',
              key: 'rule.condition'
            }
          ]
        },
        actions: {
          label: this.$t('Actions'),
          items: [
            {
              type: 'action',
              title: this.$t('Camera'),
              icon: 'mdi-video',
              key: 'action.camera'
            },
            {
              type: 'action',
              title: this.$t('Device'),
              icon: 'mdi-chip',
              key: 'action.device'
            },
            {
              type: 'action',
              title: this.$t('Arm alarm'),
              icon: 'mdi-shield-check',
              key: 'action.alarm.arm'
            },
            {
              type: 'action',
              title: this.$t('Disarm alarm'),
              icon: 'mdi-shield-off',
              key: 'action.alarm.disarm'
            },
            {
              type: 'action',
              title: this.$t('Trigger alarm'),
              icon: 'mdi-alarm-light',
              key: 'action.alarm.trigger'
            },
            {
              type: 'action',
              title: this.$t('Reset alarm'),
              icon: 'mdi-alarm-off',
              key: 'action.alarm.reset'
            },
            {
              type: 'action',
              title: this.$t('Webhook'),
              icon: 'mdi-gesture-tap',
              key: 'action.webhook'
            },
            {
              type: 'action',
              title: this.$t('Notification'),
              icon: 'mdi-email-alert',
              key: 'action.notification'
            }
          ]
        }
      }
    }
  },
  data() {
    return {}
  },
  methods: {
    onDragStart(event, el, index, group) {
      this.$emit('on-drag-start', el, index, group)
      event.dataTransfer.setData('application/vueflow', el.type)
      event.dataTransfer.effectAllowed = 'move'
      this.$store.commit('setFlowDragging', true)
      this.$store.commit('setFlowType', el.type)
      this.$store.commit('setFlowRuleIndex', index)
      this.$store.commit('setFlowRuleGroup', group)
      event.dataTransfer.setData('flow', JSON.stringify({
        el,
        index,
        group
      })
      )
    }
  }
}
</script>

<template>
  <VSheet @dragend="$store.commit('setFlowDragging', false)">
    <VList
      v-for="(item, _key) in list"
      density="compact"
    >
      <VListItemSubtitle>{{ item.label }}</VListItemSubtitle>
      <VListItem
        v-for="(el, _index) in list[_key].items"
        :key="el.type"
        slim
        nav
        density="compact"
        class="li-hover"
        rounded="lg"
        :prepend-icon="el.icon"
        :active="flow.ruleIndex === _index && flow.groupIndex === _key"
        :class="`vue-flow__node-${el.type}`"
        :draggable="true"
        @dragstart="onDragStart($event, el, _index, _key)"
      >
        {{ el.title }}
      </VListItem>
    </VList>
  </VSheet>

</template>

<style lang="scss" scoped>
.li-hover {
  cursor: move;
  transition: 0.8s;

  &:hover {
    background: rgba(0, 0, 0, 0.1);
  }
}
</style>