<template>
  <RuleNodeWrapper
    :title="flow.el.title"
    :icon="flow.el.icon"
    @on-edit-node="opened = true"
  >
    <template #handle>
      <!-- Target handles (вход) -->
      <Handle
        id="input"
        class="handler bg-secondary"
        type="target"
        position="left"
        :connectable="true"
      />
      <Handle
        id="input-bottom"
        class="handler bg-secondary"
        type="target"
        position="bottom"
        :connectable="true"
        :style="{ left: '35%' }"
      />
      <!-- Source handles (выход), чтобы можно было строить цепочки действий -->
      <Handle
        id="output"
        class="handler bg-purple"
        type="source"
        position="right"
        :connectable="true"
      />
      <Handle
        id="output-bottom"
        class="handler bg-purple"
        type="source"
        position="bottom"
        :connectable="true"
        :style="{ left: '65%' }"
      />
    </template>
    <VSheet
      v-if="action && flow.el.key === 'action.notification'"
      class="text-center"
    >
      <VChip
        v-for="to in action?.to"
        :key="to"
        class="my-1"
        size="small"
        color="primary"
        :text="to"
      />
    </VSheet>
    <VSheet
      v-else-if="flow.el.key === 'action.webhook' && action?.url"
      class="text-center"
    >
      <VChip
        class="my-1"
        size="small"
        color="primary"
        :text="action.url"
      />
    </VSheet>
    <VSheet
      v-else-if="flow.el.key === 'action.device'"
      class="text-center"
    >
      <VChip
        v-if="action?.operations?.length"
        class="my-1"
        size="small"
        color="primary"
        :text="$t('{n} operations', {n: action.operations.length})"
      />
    </VSheet>
    <VSheet
      v-else-if="flow.el.key === 'action.camera'"
      class="text-center"
    >
      <VChip
        v-if="action?.cameras?.length"
        class="my-1"
        size="small"
        color="primary"
        :text="$t('{n} cameras', {n: action.cameras.length})"
      />
    </VSheet>

    <ModalDialog
      v-model="opened"
      :title="$t('Action')"
      :subtitle="`#${flow.el.key}`"
    >
      <VSheet v-if="flow.el.key === 'action.notification'">
        <NotificationsSelect v-model="selected"/>
        <NotificationContentForm
          v-if="selected"
          v-model="action"
          class="mt-4"
        />
      </VSheet>
      <VSheet v-if="flow.el.key === 'action.webhook'">
        <ActionWebhookForm v-model="action"/>
      </VSheet>
      <VSheet v-if="flow.el.key === 'action.device'">
        <ActionDeviceForm v-model="action"/>
      </VSheet>
      <VSheet v-if="flow.el.key === 'action.camera'">
        <ActionCameraForm v-model="action"/>
      </VSheet>
      <VSheet
        v-if="flow.el.key.startsWith('action.alarm.')"
        class="text-body-2"
      >
        {{ $t('Changes the system alarm state') }}
      </VSheet>

      <template #actions>
        <VBtn
          prepend-icon="mdi-check"
          :text="$t('Apply')"
          @click="applyData"
        />
      </template>
    </ModalDialog>

  </RuleNodeWrapper>
</template>

<script>
import RuleNodeWrapper from './RuleNodeWrapper.vue'
import {Handle} from '@vue-flow/core'
import ModalDialog from '../ModalDialog.vue'
import NotificationsSelect from '../notifications/NotificationsSelect.vue'
import NotificationContentForm from '../notifications/NotificationContentForm.vue'
import ActionWebhookForm from './actions/ActionWebhookForm.vue'
import ActionDeviceForm from './actions/ActionDeviceForm.vue'
import ActionCameraForm from './actions/ActionCameraForm.vue'

export default {
  name: 'RuleActionNode',
  components: {
    ActionCameraForm,
    ActionDeviceForm,
    ActionWebhookForm,
    NotificationContentForm,
    NotificationsSelect,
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
  data() {
    return {
      opened: false,
      selected: null,
      action: {}
    }
  },
  watch: {
    selected: {
      deep: true,
      handler() {
        this.action.notification_id = this.selected
      }
    }
  },
  computed: {
    data_action() {
      return this.data.options?.action || {}
    },
    flow() {
      return this.data.flow
    },
    selectedNode() {
      return this.$store.getters['getSelectedNode']
    }
  },
  created() {
    const source = this.data_action || {}
    switch (this.flow.el.key) {
    case 'action.notification':
      this.selected = source.notification_id ?? null
      this.action = {
        notification_id: source.notification_id ?? null,
        to: source.to ?? [],
        subject: source.subject ?? '',
        message: source.message ?? '',
        attach: source.attach ?? 'auto'
      }
      break
    case 'action.webhook':
      this.action = {
        url: source.url ?? '',
        method: source.method ?? 'POST',
        body_mode: source.body_mode ?? 'envelope',
        body: source.body ?? '',
        secret: source.secret ?? '',
        headers: source.headers ?? {},
        timeout: source.timeout ?? 10,
        retries: source.retries ?? 1
      }
      break
    case 'action.device':
      this.action = {
        operations: Array.isArray(source.operations) ? source.operations : []
      }
      break
    case 'action.camera':
      this.action = {
        cameras: Array.isArray(source.cameras) ? source.cameras : [],
        operations: Array.isArray(source.operations) && source.operations.length > 0
          ? source.operations
          : [{op: 'screenshot', duration: 10}]
      }
      break
    default:
      this.action = {...source}
    }
  },
  methods: {
    applyData() {
      const payload = {...this.action}
      if (this.flow.el.key === 'action.notification') {
        payload.notification_id = this.selected
      }
      if (this.flow.el.key === 'action.webhook') {
        payload.timeout = Number(payload.timeout) || 10
        payload.retries = Number(payload.retries) || 0
      }
      this.$store.commit('updateNodeDataOptions', {
        id: this.selectedNode.id,
        options: {action: payload}
      })
      this.opened = false
    }
  }
}
</script>

<style>
</style>
