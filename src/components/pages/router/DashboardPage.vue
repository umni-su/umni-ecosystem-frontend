<script>
import Draggable from 'vuedraggable'
import DashboardWidgetCard from '../../chunks/dashboard/DashboardWidgetCard.vue'
import DashboardWidgetCatalog from '../../chunks/dashboard/DashboardWidgetCatalog.vue'
import DashboardWidgetSettings from '../../chunks/dashboard/DashboardWidgetSettings.vue'
import DashboardSettingsDialog from '../../chunks/dashboard/DashboardSettingsDialog.vue'
import AlarmToggleWidget from '../../chunks/dashboard/AlarmToggleWidget.vue'
import SecurityToggleWidget from '../../chunks/dashboard/SecurityToggleWidget.vue'
import ConfirmationDialog from '../../chunks/ConfirmationDialog.vue'
import {
  createErrorNotification,
  createSuccessNotification
} from '../../../js/helpers/notificationHelper.js'

const ROW_HEIGHT = 76
const GAP = 12
const COLUMNS = 12

function cloneWidgets(widgets) {
  return (widgets || []).map(widget => ({
    ...widget,
    options: widget.options ? JSON.parse(JSON.stringify(widget.options)) : widget.options
  }))
}

export default {
  name: 'DashboardPage',
  components: {
    AlarmToggleWidget,
    SecurityToggleWidget,
    ConfirmationDialog,
    DashboardWidgetCard,
    Draggable,
    DashboardWidgetCatalog,
    DashboardWidgetSettings,
    DashboardSettingsDialog
  },
  data() {
    return {
      layout: [],
      editMode: false,
      dialogCatalog: false,
      dialogWidgetSettings: false,
      dialogDashboardSettings: false,
      settingsDescriptor: null,
      settingsWidget: null,
      settingsDashboard: null,
      saving: false,
      dragging: false,
      resizeState: null,
      pollTimer: null,
      pollBusy: false,
      ROW_HEIGHT,
      GAP
    }
  },
  computed: {
    dashboards() {
      return this.$store.getters['dashboards/getDashboards']
    },
    currentId() {
      return this.$store.getters['dashboards/getCurrentId']
    },
    dashboard() {
      return this.$store.getters['dashboards/getCurrentDashboard']
    },
    catalog() {
      return this.$store.getters['dashboards/getCatalog']
    },
    catalogMap() {
      return this.$store.getters['dashboards/getCatalogMap']
    },
    canManage() {
      return this.$store.getters['dashboards/getCanManage']
    },
    dashboardOptions() {
      return this.dashboards.map(item => ({
        value: item.id,
        title: item.name
      }))
    },
    pollInterval() {
      let interval = 5000
      for (const widget of this.layout) {
        if (widget.visible === false) {
          continue
        }
        const descriptor = this.catalogMap[widget.type]
        if (descriptor?.refresh_ms) {
          interval = Math.min(interval, descriptor.refresh_ms)
        }
      }
      return Math.max(2000, Math.min(interval, 30000))
    },
    resizeWidgetId() {
      return this.resizeState?.widgetId ?? null
    },
    isMobile() {
      return this.$vuetify.display.mobile
    }
  },
  watch: {
    dashboard: {
      deep: true,
      immediate: true,
      handler(value) {
        if (!this.dragging && !this.resizeState) {
          this.layout = cloneWidgets(value?.widgets || [])
        }
      }
    },
    pollInterval() {
      this.restartPolling()
    }
  },
  async mounted() {
    this.$store.commit('setTitle', this.$t('Dashboard'))
    try {
      await Promise.all([
        this.$store.dispatch('dashboards/loadDashboards'),
        this.$store.dispatch('dashboards/loadCatalog')
      ])
    } catch (e) {
      this.notifyError(e)
    }
    this.syncLayoutFromDashboard()
    this.restartPolling()
    await this.refreshData(false)
  },
  unmounted() {
    this.stopPolling()
    this.removePointerListeners()
  },
  methods: {
    notifyError(e) {
      const detail = e?.response?.data?.detail ?? e?.response?.data?.message ?? e?.message ?? String(e)
      this.$store.commit('addNotification', createErrorNotification(
        typeof detail === 'string' ? detail : JSON.stringify(detail)
      ))
    },
    notifySuccess(text) {
      this.$store.commit('addNotification', createSuccessNotification(text))
    },
    payloadFor(widget) {
      return this.$store.getters['dashboards/getWidgetData'](widget.id)
    },
    descriptorFor(widget) {
      return this.catalogMap[widget.type] || null
    },
    itemStyle(widget) {
      return {
        gridColumn: `span ${this.isMobile ? COLUMNS : widget.w}`,
        gridRow: `span ${widget.h}`
      }
    },
    async refreshData(silent = true) {
      if (!this.dashboard || this.pollBusy) {
        return
      }
      if (document.hidden) {
        return
      }
      const widgetIds = this.layout
        .filter(widget => widget.visible !== false)
        .map(widget => widget.id)
      if (!widgetIds.length) {
        return
      }
      this.pollBusy = true
      try {
        await this.$store.dispatch('dashboards/loadData', {
          dashboard_id: this.dashboard.id,
          widget_ids: widgetIds
        })
      } catch (e) {
        if (!silent) {
          this.notifyError(e)
        }
      } finally {
        this.pollBusy = false
      }
    },
    restartPolling() {
      this.stopPolling()
      this.pollTimer = setInterval(() => this.refreshData(true), this.pollInterval)
    },
    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },
    async selectDashboard(id) {
      if (id === this.currentId) {
        return
      }
      this.editMode = false
      this.$store.dispatch('dashboards/setCurrentDashboard', id)
      this.syncLayoutFromDashboard()
      this.restartPolling()
      await this.refreshData(false)
    },
    syncLayoutFromDashboard() {
      this.layout = cloneWidgets(this.dashboard?.widgets || [])
    },
    toggleEdit() {
      this.editMode = !this.editMode
      if (!this.editMode) {
        this.syncLayoutFromDashboard()
      }
    },
    async saveLayout() {
      if (!this.dashboard) {
        return
      }
      const items = this.layout.map((widget, index) => ({
        id: widget.id,
        x: 0,
        y: index,
        w: widget.w,
        h: widget.h,
        visible: widget.visible !== false,
        sort_order: index
      }))
      try {
        await this.$store.dispatch('dashboards/saveLayout', {
          dashboard_id: this.dashboard.id,
          items
        })
        this.syncLayoutFromDashboard()
      } catch (e) {
        this.notifyError(e)
        this.syncLayoutFromDashboard()
      }
    },
    columnWidth() {
      const ref = this.$refs.grid
      const el = ref?.$el || ref
      if (!el) {
        return 80
      }
      return Math.max((el.clientWidth - GAP * (COLUMNS - 1)) / COLUMNS, 20)
    },
    onDragStart() {
      this.dragging = true
      document.body.style.userSelect = 'none'
    },
    async onDragEnd() {
      this.dragging = false
      document.body.style.userSelect = ''
      await this.$nextTick()
      await this.saveLayout()
    },
    startResize(event, widget) {
      if (!this.editMode || this.isMobile) {
        return
      }
      const descriptor = this.descriptorFor(widget)
      this.resizeState = {
        widgetId: widget.id,
        startX: event.clientX,
        startY: event.clientY,
        origW: widget.w,
        origH: widget.h,
        minW: descriptor?.min_w || 2,
        minH: descriptor?.min_h || 2,
        colWidth: this.columnWidth()
      }
      document.body.style.userSelect = 'none'
      window.addEventListener('pointermove', this.onPointerMove)
      window.addEventListener('pointerup', this.onPointerUp)
      window.addEventListener('pointercancel', this.onPointerUp)
    },
    removePointerListeners() {
      document.body.style.userSelect = ''
      window.removeEventListener('pointermove', this.onPointerMove)
      window.removeEventListener('pointerup', this.onPointerUp)
      window.removeEventListener('pointercancel', this.onPointerUp)
    },
    onPointerMove(event) {
      if (this.resizeState) {
        this.resizeWidget(this.resizeState, event)
      }
    },
    resizeWidget(state, event) {
      const item = this.layout.find(widget => widget.id === state.widgetId)
      if (!item) {
        return
      }
      const dw = Math.round((event.clientX - state.startX) / (state.colWidth + GAP))
      const dh = Math.round((event.clientY - state.startY) / (ROW_HEIGHT + GAP))
      const nextW = Math.max(state.minW, Math.min(state.origW + dw, COLUMNS))
      const nextH = Math.max(state.minH, state.origH + dh)
      if (item.w !== nextW || item.h !== nextH) {
        item.w = nextW
        item.h = nextH
      }
    },
    async onPointerUp() {
      const wasResizing = !!this.resizeState
      this.resizeState = null
      this.removePointerListeners()
      if (wasResizing) {
        await this.saveLayout()
      }
    },
    openWidgetSettings(widget) {
      this.settingsDescriptor = this.descriptorFor(widget)
      this.settingsWidget = widget
      this.dialogWidgetSettings = true
    },
    onCatalogSelect(descriptor) {
      this.settingsDescriptor = descriptor
      this.settingsWidget = null
      this.dialogWidgetSettings = true
    },
    async onSettingsSave({title, options}) {
      if (!this.dashboard) {
        return
      }
      this.saving = true
      try {
        if (this.settingsWidget?.id) {
          await this.$store.dispatch('dashboards/updateWidget', {
            dashboard_id: this.dashboard.id,
            widget_id: this.settingsWidget.id,
            model: {title, options}
          })
        } else {
          const descriptor = this.settingsDescriptor
          await this.$store.dispatch('dashboards/createWidget', {
            dashboard_id: this.dashboard.id,
            model: {
              type: descriptor.type,
              title,
              options,
              w: descriptor.default_w,
              h: descriptor.default_h
            }
          })
        }
        this.dialogWidgetSettings = false
        this.notifySuccess(this.$t('Saved'))
        this.syncLayoutFromDashboard()
        await this.refreshData(true)
      } catch (e) {
        this.notifyError(e)
      } finally {
        this.saving = false
      }
    },
    async deleteWidget(widget) {
      if (!this.dashboard) {
        return
      }
      const ok = await this.$refs.confirm.show({
        title: this.$t('Delete widget'),
        message: this.$t('Widget will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) {
        return
      }
      try {
        await this.$store.dispatch('dashboards/deleteWidget', {
          dashboard_id: this.dashboard.id,
          widget_id: widget.id
        })
        this.syncLayoutFromDashboard()
        this.notifySuccess(this.$t('Deleted'))
      } catch (e) {
        this.notifyError(e)
      }
    },
    openDashboardSettings(dashboard) {
      this.settingsDashboard = dashboard
      this.dialogDashboardSettings = true
    },
    openNewDashboard() {
      this.settingsDashboard = null
      this.dialogDashboardSettings = true
    },
    async onDashboardSave(payload) {
      this.saving = true
      try {
        if (this.settingsDashboard?.id) {
          await this.$store.dispatch('dashboards/updateDashboard', {
            id: this.settingsDashboard.id,
            model: payload
          })
        } else {
          await this.$store.dispatch('dashboards/createDashboard', payload)
        }
        this.dialogDashboardSettings = false
        this.notifySuccess(this.$t('Saved'))
        this.syncLayoutFromDashboard()
        this.restartPolling()
        await this.refreshData(true)
      } catch (e) {
        this.notifyError(e)
      } finally {
        this.saving = false
      }
    },
    async deleteCurrentDashboard() {
      if (!this.dashboard) {
        return
      }
      const ok = await this.$refs.confirm.show({
        title: this.$t('Delete dashboard'),
        message: this.$t('Dashboard and all its widgets will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) {
        return
      }
      try {
        await this.$store.dispatch('dashboards/deleteDashboard', this.dashboard.id)
        this.$store.dispatch('dashboards/clearData')
        this.syncLayoutFromDashboard()
        this.restartPolling()
        await this.refreshData(true)
        this.notifySuccess(this.$t('Deleted'))
      } catch (e) {
        this.notifyError(e)
      }
    }
  }
}
</script>

<template>
  <VSheet class="fill-height pa-2 pa-sm-4 dashboard-page">
    <div class="dashboard-toolbar mb-3">
      <div class="d-flex align-center ga-2 flex-wrap">
        <VSelect
          v-if="dashboards.length > 1 || canManage"
          :model-value="currentId"
          :items="dashboardOptions"
          item-title="title"
          item-value="value"
          variant="outlined"
          density="compact"
          hide-details
          class="dashboard-select"
          @update:model-value="selectDashboard"
        />
        <VChip v-else-if="dashboard" variant="tonal">
          {{ dashboard.name }}
        </VChip>
        <AlarmToggleWidget/>
        <SecurityToggleWidget/>
      </div>
      <div
        v-if="canManage"
        class="d-flex align-center ga-2 flex-wrap"
      >
        <VBtn
          variant="text"
          size="small"
          prepend-icon="mdi-plus"
          @click="openNewDashboard"
        >
          {{ $t('Add dashboard') }}
        </VBtn>
        <template v-if="dashboard">
          <VBtn
            variant="text"
            size="small"
            prepend-icon="mdi-pencil-outline"
            @click="openDashboardSettings(dashboard)"
          >
            {{ $t('Edit dashboard') }}
          </VBtn>
          <VBtn
            variant="text"
            size="small"
            color="error"
            prepend-icon="mdi-trash-can-outline"
            @click="deleteCurrentDashboard"
          >
            {{ $t('Delete dashboard') }}
          </VBtn>
          <VBtn
            :variant="editMode ? 'flat' : 'tonal'"
            :color="editMode ? 'primary' : 'default'"
            size="small"
            :prepend-icon="editMode ? 'mdi-check' : 'mdi-pencil'"
            @click="toggleEdit"
          >
            {{ $t(editMode ? 'Done' : 'Edit') }}
          </VBtn>
          <VBtn
            v-if="editMode"
            variant="tonal"
            color="primary"
            size="small"
            prepend-icon="mdi-plus"
            @click="dialogCatalog = true"
          >
            {{ $t('Add widget') }}
          </VBtn>
        </template>
      </div>
    </div>

    <VAlert
      v-if="editMode"
      type="info"
      variant="tonal"
      density="compact"
      class="mb-3"
    >
      {{ $t('Drag widgets to move, resize from the lower right corner, click the gear to configure') }}
    </VAlert>

    <Draggable
      v-if="layout.length"
      ref="grid"
      v-model="layout"
      item-key="id"
      tag="div"
      class="dashboard-grid"
      :class="{'dashboard-grid--edit': editMode, 'dashboard-grid--dragging': dragging}"
      handle=".dash-widget__handle"
      :animation="200"
      :disabled="!editMode"
      ghost-class="dashboard-grid__ghost"
      chosen-class="dashboard-grid__chosen"
      @start="onDragStart"
      @end="onDragEnd"
    >
      <template #item="{element}">
        <div
          v-show="element.visible !== false"
          class="dashboard-grid__item"
          :class="{'dashboard-grid__item--resizing': resizeWidgetId === element.id}"
          :style="itemStyle(element)"
        >
          <DashboardWidgetCard
            :widget="element"
            :descriptor="descriptorFor(element)"
            :payload="payloadFor(element)"
            :edit="editMode"
            :resizable="!isMobile"
            @resize-start="startResize($event, element)"
            @settings="openWidgetSettings(element)"
            @delete="deleteWidget(element)"
          />
        </div>
      </template>
    </Draggable>

    <VEmptyState
      v-else
      class="mt-8"
    >
      <template #title>{{ $t('Dashboard is empty') }}</template>
      <template #text>{{ $t('Add widgets to see data') }}</template>
      <template
        v-if="canManage"
        #actions
      >
        <VBtn
          variant="tonal"
          color="primary"
          prepend-icon="mdi-plus"
          @click="dialogCatalog = true"
        >
          {{ $t('Add widget') }}
        </VBtn>
      </template>
    </VEmptyState>

    <DashboardWidgetCatalog
      v-model="dialogCatalog"
      :catalog="catalog"
      @select="onCatalogSelect"
    />
    <DashboardWidgetSettings
      v-model="dialogWidgetSettings"
      :descriptor="settingsDescriptor"
      :widget="settingsWidget"
      :saving="saving"
      @save="onSettingsSave"
    />
    <DashboardSettingsDialog
      v-model="dialogDashboardSettings"
      :dashboard="settingsDashboard"
      :saving="saving"
      @save="onDashboardSave"
    />
    <ConfirmationDialog ref="confirm"/>
  </VSheet>
</template>

<style scoped>
.dashboard-page {
  overflow-y: auto;
}

.dashboard-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.dashboard-select {
  min-width: 220px;
  max-width: 320px;
}

@media (max-width: 600px) {
  .dashboard-select {
    min-width: 0;
    width: 100%;
    max-width: none;
  }
}

.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-auto-rows: 76px;
  grid-auto-flow: row dense;
  gap: 12px;
  align-content: start;
  padding-bottom: 16px;
  touch-action: none;
}

.dashboard-grid__item {
  min-width: 0;
  min-height: 0;
}

.dashboard-grid__item--resizing {
  z-index: 2;
}

.dashboard-grid__item--resizing :deep(.dash-widget) {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}

.dashboard-grid__ghost {
  opacity: 0.35;
}

.dashboard-grid__ghost :deep(.dash-widget) {
  border-style: dashed;
}

.dashboard-grid__chosen {
  z-index: 3;
}

.dashboard-grid__chosen :deep(.dash-widget) {
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22);
}
</style>
