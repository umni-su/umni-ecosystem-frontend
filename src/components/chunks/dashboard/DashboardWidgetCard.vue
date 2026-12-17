<script>
import DashboardWidgetRenderer from './DashboardWidgetRenderer.vue'

export default {
  name: 'DashboardWidgetCard',
  components: {DashboardWidgetRenderer},
  props: {
    widget: {
      type: Object,
      required: true
    },
    descriptor: {
      type: Object,
      default: null
    },
    payload: {
      type: Object,
      default: null
    },
    edit: {
      type: Boolean,
      default: false
    },
    resizable: {
      type: Boolean,
      default: true
    }
  },
  emits: ['resize-start', 'settings', 'delete'],
  computed: {
    title() {
      return this.widget.title || this.payload?.data?.title || this.descriptor?.title || this.widget.type
    },
    icon() {
      return this.descriptor?.icon || 'mdi-widgets-outline'
    },
    state() {
      return this.payload?.state || null
    },
    link() {
      return this.payload?.data?.link || null
    }
  },
  methods: {
    resolveLink(link) {
      if (!link) {
        return null
      }
      if (link.route) {
        return {
          name: link.route,
          params: link.params || (link.id !== undefined ? {id: link.id} : {})
        }
      }
      if (link.type === 'camera' && link.id !== undefined) {
        return {name: 'camera', params: {id: link.id}}
      }
      if (link.type === 'device' && link.id !== undefined) {
        return {name: 'device', params: {id: link.id}}
      }
      return null
    },
    onCardClick(event) {
      if (this.edit || !this.link) {
        return
      }
      if (event?.target?.closest?.('.dash-widget__interactive, button, .v-btn, .v-input, .v-switch')) {
        return
      }
      const route = this.resolveLink(this.link)
      if (route) {
        this.$router.push(route)
      }
    }
  }
}
</script>

<template>
  <VCard
    border="md"
    elevation="0"
    class="dash-widget"
    :class="{'dash-widget--edit': edit, 'dash-widget--link': !!link && !edit}"
    @click="onCardClick"
  >
    <div
      class="dash-widget__header"
      :class="{'dash-widget__header--draggable': edit}"
    >
      <div class="dash-widget__handle dash-widget__heading">
        <span
          v-if="edit"
          class="dash-widget__drag"
        >
          <VIcon
            icon="mdi-drag"
            size="18"
          />
        </span>
        <VIcon
          v-else
          :icon="icon"
          size="18"
          class="opacity-50"
        />
        <div class="dash-widget__title">{{ title }}</div>
      </div>
      <VIcon
        v-if="link && !edit"
        icon="mdi-arrow-top-right"
        size="16"
        class="opacity-40"
      />
      <VIcon
        v-if="state && state !== 'ok'"
        v-tooltip="$t(state === 'unavailable' ? 'Unavailable' : 'Error')"
        :icon="state === 'unavailable' ? 'mdi-block-helper' : 'mdi-alert-circle-outline'"
        :color="state === 'unavailable' ? 'warning' : 'error'"
        size="16"
      />
      <template v-if="edit">
        <VBtn
          v-tooltip="$t('Settings')"
          icon="mdi-cog-outline"
          variant="text"
          size="x-small"
          density="comfortable"
          @click.stop="$emit('settings')"
        />
        <VBtn
          v-tooltip="$t('Delete')"
          icon="mdi-trash-can-outline"
          variant="text"
          color="error"
          size="x-small"
          density="comfortable"
          @click.stop="$emit('delete')"
        />
      </template>
    </div>
    <div class="dash-widget__body">
      <DashboardWidgetRenderer
        :payload="payload"
        :descriptor="descriptor"
        :disabled="edit"
      />
    </div>
    <div
      v-if="edit && resizable"
      class="dash-widget__resize"
      @pointerdown.prevent.stop="$emit('resize-start', $event)"
    >
      <VIcon
        icon="mdi-resize-bottom-right"
        size="16"
      />
    </div>
  </VCard>
</template>

<style scoped>
.dash-widget {
  position: relative;
  height: 100%;
  width: 100%;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.dash-widget--edit {
  border-color: rgba(59, 130, 246, 0.55);
  box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.15);
}

.dash-widget--link {
  cursor: pointer;
}

.dash-widget--link:hover {
  border-color: rgba(59, 130, 246, 0.45);
}

.dash-widget__header {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 8px 4px 10px;
  min-height: 36px;
  flex: 0 0 auto;
}

.dash-widget__heading {
  flex-grow: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 20px;
}

.dash-widget__header--draggable .dash-widget__heading {
  cursor: grab;
}

.dash-widget__header--draggable .dash-widget__heading:active {
  cursor: grabbing;
}

.dash-widget__title {
  flex-grow: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dash-widget__body {
  flex-grow: 1;
  min-height: 0;
}

.dash-widget__drag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  margin: 0;
  padding: 0;
  cursor: grab;
  opacity: 0.7;
  color: rgb(var(--v-theme-on-surface));
}

.dash-widget__drag:active {
  cursor: grabbing;
}

.dash-widget__resize {
  position: absolute;
  right: 2px;
  bottom: 2px;
  cursor: nwse-resize;
  opacity: 0.45;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgb(var(--v-theme-on-surface));
}

.dash-widget__resize:hover {
  opacity: 1;
}
</style>
