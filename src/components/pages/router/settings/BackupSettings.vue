<script>
import moment from 'moment'
import ModalDialog from '../../../chunks/ModalDialog.vue'
import ConfirmationDialog from '../../../chunks/ConfirmationDialog.vue'
import StorageSelect from '../../../chunks/storage/StorageSelect.vue'
import BackupComponentsSelect from '../../../chunks/backup/BackupComponentsSelect.vue'
import formatBytes from '../../../../js/helpers/formatBytes.js'
import {
  createErrorNotification,
  createSuccessNotification,
  createWarningNotification
} from '../../../../js/helpers/notificationHelper.js'

export default {
  name: 'BackupSettings',
  components: {
    BackupComponentsSelect,
    ConfirmationDialog,
    ModalDialog,
    StorageSelect
  },
  data() {
    return {
      scheduleOpen: false,
      scheduleModel: {
        name: '',
        enabled: true,
        storage_id: null,
        preset: 'full',
        selection: {},
        frequency: 'DAY',
        interval: 1,
        at_time: '03:00',
        compression_level: 3,
        retention_keep: 10,
        retention_days: 30
      },
      manualOpen: false,
      manualModel: {
        storage_id: null,
        preset: 'full',
        selection: {},
        compression_level: 3
      },
      historyParams: {
        page: 1,
        size: 20
      },
      restoringId: null,
      deletingId: null,
      cancellingId: null,
      downloadingId: null,
      downloadProgress: 0,
      pollTimer: null
    }
  },
  computed: {
    components() {
      return this.$store.getters['backups/getComponents']
    },
    schedules() {
      return this.$store.getters['backups/getSchedules']
    },
    history() {
      return this.$store.getters['backups/getHistory']
    },
    loading() {
      return this.$store.getters['backups/isLoading']
    },
    loadingHistory() {
      return this.$store.getters['backups/isLoadingHistory']
    },
    storages() {
      return this.$store.getters['getStorages']
    },
    backupStorages() {
      return this.storages.filter((storage) => {
        if (!storage.active) {
          return false
        }
        if (!storage.capabilities || storage.capabilities.length === 0) {
          return true
        }
        return storage.capabilities.includes('backup')
      })
    },
    frequencyItems() {
      return [
        {value: 'MINUTE', title: this.$t('Every N minutes')},
        {value: 'HOUR', title: this.$t('Every N hours')},
        {value: 'DAY', title: this.$t('Every N days')},
        {value: 'WEEK', title: this.$t('Every N weeks')},
        {value: 'MONDAY', title: this.$t('Monday')},
        {value: 'TUESDAY', title: this.$t('Tuesday')},
        {value: 'WEDNESDAY', title: this.$t('Wednesday')},
        {value: 'THURSDAY', title: this.$t('Thursday')},
        {value: 'FRIDAY', title: this.$t('Friday')},
        {value: 'SATURDAY', title: this.$t('Saturday')},
        {value: 'SUNDAY', title: this.$t('Sunday')}
      ]
    },
    weekdays() {
      return ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
    },
    isWeekday() {
      return this.weekdays.includes(this.scheduleModel.frequency)
    },
    showAtTime() {
      return this.weekdays.includes(this.scheduleModel.frequency)
          || ['DAY', 'WEEK'].includes(this.scheduleModel.frequency)
    },
    hasActiveJobs() {
      return (this.history?.items || []).some((item) => ['pending', 'running'].includes(item.status))
    }
  },
  async mounted() {
    await Promise.all([
      this.$store.dispatch('getStorages'),
      this.$store.dispatch('backups/getComponents'),
      this.$store.dispatch('backups/getSchedules'),
      this.loadHistory()
    ])
    this.pollTimer = setInterval(() => {
      if (this.hasActiveJobs) {
        this.loadHistory()
      }
    }, 2000)
  },
  beforeUnmount() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  },
  methods: {
    formatBytes,
    formatDate(value) {
      return value ? moment(value).format('YYYY-MM-DD HH:mm:ss') : '—'
    },
    storageName(id) {
      const storage = this.storages.find((item) => item.id === id)
      return storage ? storage.name : `#${id}`
    },
    errorDetail(e) {
      const detail = e.response?.data?.detail ?? e.response?.data?.message ?? e.message
      return typeof detail === 'string' ? detail : JSON.stringify(detail)
    },
    notifyError(e) {
      this.$store.commit('addNotification', createErrorNotification(this.errorDetail(e)))
    },
    notifySuccess(text) {
      this.$store.commit('addNotification', createSuccessNotification(text))
    },
    defaultSelection() {
      const result = {}
      this.components.forEach((component) => {
        result[component.id] = {
          data: !!component.has_data,
          files: !!component.has_files
        }
      })
      return result
    },
    hasSelection(selection) {
      return Object.values(selection || {}).some((flags) => flags?.data || flags?.files)
    },
    onPresetChange(model) {
      if (model.preset === 'custom') {
        if (!this.hasSelection(model.selection)) {
          model.selection = this.defaultSelection()
        }
      } else {
        model.selection = {}
      }
    },
    selectionSummary(backup) {
      if (backup.preset === 'full') {
        return this.$t('Full')
      }
      const selected = Object.entries(backup.selection || {})
        .filter(([, flags]) => flags?.data || flags?.files)
        .map(([id]) => {
          const component = this.components.find((item) => item.id === id)
          return component ? this.$t(component.name) : id
        })
      return selected.join(', ') || '—'
    },
    statusColor(status) {
      return {
        success: 'success',
        failed: 'error',
        running: 'info',
        pending: 'warning',
        cancelled: 'secondary'
      }[status] || 'default'
    },
    isActive(backup) {
      return ['pending', 'running'].includes(backup.status)
    },
    progress(backup) {
      return backup.stats?.progress || null
    },
    progressPercent(backup) {
      const percent = this.progress(backup)?.percent
      return percent === undefined ? null : percent
    },
    progressText(backup) {
      if (backup.status === 'pending') {
        return this.$t('pending')
      }
      const p = this.progress(backup)
      if (!p) {
        return ''
      }
      const phaseLabels = {
        collecting: this.$t('Collecting files'),
        dumping: this.$t('Dumping database'),
        files: this.$t('Writing files'),
        finalizing: this.$t('Finalizing'),
        done: this.$t('Done'),
        cancelled: this.$t('Cancelled'),
        failed: this.$t('failed')
      }
      let text = phaseLabels[p.phase] || p.phase
      if (p.phase === 'files') {
        const parts = []
        if (p.files_total !== undefined && p.files_total !== null) {
          parts.push(`${p.files_done || 0}/${p.files_total}`)
        }
        if (p.bytes_total) {
          const done = formatBytes(p.bytes_done || 0)
          const total = formatBytes(p.bytes_total)
          parts.push(`${done.val} ${done.size} / ${total.val} ${total.size}`)
        }
        if (parts.length) {
          text += ` · ${parts.join(' · ')}`
        }
      }
      if (p.percent !== undefined && p.percent !== null) {
        text += ` · ${p.percent}%`
      }
      return text
    },
    async loadHistory() {
      await this.$store.dispatch('backups/getHistory', this.historyParams)
    },
    async changePage(page) {
      this.historyParams.page = page
      await this.loadHistory()
    },
    async refreshAll() {
      await Promise.all([
        this.$store.dispatch('getStorages'),
        this.$store.dispatch('backups/getComponents'),
        this.$store.dispatch('backups/getSchedules'),
        this.loadHistory()
      ])
    },
    openManual() {
      this.manualModel = {
        storage_id: this.backupStorages[0]?.id ?? null,
        preset: 'full',
        selection: {},
        compression_level: 3
      }
      this.manualOpen = true
    },
    async createManual() {
      if (!this.manualModel.storage_id) {
        this.$store.commit('addNotification', createWarningNotification(this.$t('Select storage')))
        return
      }
      if (this.manualModel.preset === 'custom' && !this.hasSelection(this.manualModel.selection)) {
        this.$store.commit('addNotification', createWarningNotification(this.$t('Nothing selected')))
        return
      }
      try {
        const payload = {
          storage_id: this.manualModel.storage_id,
          preset: this.manualModel.preset,
          compression_level: this.manualModel.compression_level,
          selection: this.manualModel.preset === 'custom' ? this.manualModel.selection : null
        }
        await this.$store.dispatch('backups/createBackup', payload)
        this.notifySuccess(this.$t('Backup started'))
        this.manualOpen = false
      } catch (e) {
        this.notifyError(e)
      }
    },
    emptySchedule() {
      return {
        name: '',
        enabled: true,
        storage_id: this.backupStorages[0]?.id ?? null,
        preset: 'full',
        selection: {},
        frequency: 'DAY',
        interval: 1,
        at_time: '03:00',
        compression_level: 3,
        retention_keep: 10,
        retention_days: 30
      }
    },
    openSchedule(schedule = null) {
      if (schedule) {
        const model = {...this.emptySchedule(), ...schedule}
        model.selection = {...(schedule.selection || {})}
        if (model.preset === 'custom' && !this.hasSelection(model.selection)) {
          model.selection = this.defaultSelection()
        }
        this.scheduleModel = model
      } else {
        this.scheduleModel = this.emptySchedule()
      }
      this.scheduleOpen = true
    },
    async saveSchedule() {
      const model = this.scheduleModel
      if (!model.name || !model.name.trim()) {
        this.$store.commit('addNotification', createWarningNotification(this.$t('Enter name')))
        return
      }
      if (!model.storage_id) {
        this.$store.commit('addNotification', createWarningNotification(this.$t('Select storage')))
        return
      }
      if (model.preset === 'custom' && !this.hasSelection(model.selection)) {
        this.$store.commit('addNotification', createWarningNotification(this.$t('Nothing selected')))
        return
      }
      const payload = {
        ...model,
        interval: this.weekdays.includes(model.frequency) ? 1 : Math.max(1, parseInt(model.interval || 1, 10)),
        at_time: this.showAtTime ? model.at_time : null,
        selection: model.preset === 'custom' ? model.selection : null
      }
      try {
        await this.$store.dispatch('backups/saveSchedule', payload)
        this.notifySuccess(this.$t('Saved'))
        this.scheduleOpen = false
      } catch (e) {
        this.notifyError(e)
      }
    },
    async toggleSchedule(schedule) {
      try {
        await this.$store.dispatch('backups/saveSchedule', {
          ...schedule,
          enabled: !schedule.enabled
        })
        this.notifySuccess(schedule.enabled ? this.$t('Disabled') : this.$t('Enabled'))
      } catch (e) {
        this.notifyError(e)
      }
    },
    async deleteSchedule(schedule) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete schedule'),
        message: this.$t('The schedule will be removed. Existing backups will be kept.'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) {
        return
      }
      try {
        await this.$store.dispatch('backups/deleteSchedule', schedule.id)
        this.notifySuccess(this.$t('Deleted'))
      } catch (e) {
        this.notifyError(e)
      }
    },
    backupSizeLabel(backup) {
      if (!backup.size_bytes) {
        return '—'
      }
      const size = formatBytes(backup.size_bytes)
      return `${size.val} ${size.size}`
    },
    async downloadBackup(backup) {
      if (this.downloadingId !== null) {
        return
      }
      const ok = await this.$refs.conf.show({
        title: this.$t('Download backup'),
        message: this.$t('Backup contains sensitive data. Download size: {size}. Continue?', {
          size: this.backupSizeLabel(backup)
        }),
        okText: this.$t('Download'),
        okIcon: 'mdi-download',
        okColor: 'primary'
      })
      if (!ok) {
        return
      }
      this.downloadingId = backup.id
      this.downloadProgress = 0
      try {
        const blob = await this.$store.dispatch('backups/downloadBackup', {
          backup,
          onProgress: (progress) => {
            this.downloadProgress = progress
          }
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `backup-${backup.id}.bck.zst`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        this.notifySuccess(this.$t('Backup downloaded'))
      } catch (e) {
        this.notifyError(e)
      } finally {
        this.downloadingId = null
        this.downloadProgress = 0
      }
    },
    async cancelBackup(backup) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Cancel backup'),
        message: this.$t('The active backup will be stopped and marked as cancelled.'),
        okText: this.$t('Cancel backup'),
        okIcon: 'mdi-stop-circle',
        okColor: 'error'
      })
      if (!ok) {
        return
      }
      this.cancellingId = backup.id
      try {
        await this.$store.dispatch('backups/cancelBackup', backup.id)
        this.$store.commit('addNotification', createWarningNotification(this.$t('Backup cancelled')))
      } catch (e) {
        this.notifyError(e)
      } finally {
        this.cancellingId = null
      }
    },
    async restoreBackup(backup) {
      const ok = await this.$refs.conf.show({
        title: `${this.$t('Restore backup')} #${backup.id}`,
        message: this.$t('Restore backup #{id} will overwrite current data from this backup. Database restore is performed in place and may require an application restart. Backup history and logs will roll back to the snapshot. Continue?', {
          id: backup.id
        }),
        okText: this.$t('Restore'),
        okIcon: 'mdi-restore',
        okColor: 'warning'
      })
      if (!ok) {
        return
      }
      this.restoringId = backup.id
      try {
        await this.$store.dispatch('backups/restoreBackup', {id: backup.id})
        this.notifySuccess(this.$t('Backup restored'))
      } catch (e) {
        this.notifyError(e)
      } finally {
        this.restoringId = null
      }
    },
    async deleteBackup(backup) {
      const ok = await this.$refs.conf.show({
        title: this.$t('Delete backup'),
        message: this.$t('Backup file and history record will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      })
      if (!ok) {
        return
      }
      this.deletingId = backup.id
      try {
        await this.$store.dispatch('backups/deleteBackup', backup.id)
        this.notifySuccess(this.$t('Deleted'))
      } catch (e) {
        this.notifyError(e)
      } finally {
        this.deletingId = null
      }
    }
  }
}
</script>

<template>
  <div>
    <VCard
      variant="text"
      class="mt-3"
    >
      <template #title>
        {{ $t('Backup and restore') }}
      </template>
      <template #append>
        <VBtn
          variant="tonal"
          color="primary"
          prepend-icon="mdi-backup-restore"
          :disabled="backupStorages.length === 0"
          @click="openManual"
        >
          {{ $t('Create backup') }}
        </VBtn>
        <VBtn
          variant="plain"
          density="comfortable"
          icon="mdi-reload"
          :loading="loading"
          :disabled="loading"
          @click="refreshAll"
        />
      </template>
      <template #text>
        <VAlert
          v-if="backupStorages.length === 0"
          type="warning"
          variant="tonal"
          class="mb-3"
        >
          {{ $t('No backup storages configured. Add a storage with backup support in storage settings.') }}
          <VBtn
            variant="text"
            :to="{name: 'storages'}"
            class="ml-2"
          >
            {{ $t('Storages') }}
          </VBtn>
        </VAlert>

        <div class="d-flex align-center mb-2">
          <div class="text-subtitle-1 opacity-70">{{ $t('Backup schedules') }}</div>
          <VSpacer/>
          <VBtn
            variant="tonal"
            size="small"
            prepend-icon="mdi-plus"
            :disabled="backupStorages.length === 0"
            @click="openSchedule()"
          >
            {{ $t('Add schedule') }}
          </VBtn>
        </div>
        <VList
          v-if="schedules.length"
          density="compact"
          nav
          border
          rounded
        >
          <VListItem
            v-for="schedule in schedules"
            :key="schedule.id"
            :class="{'opacity-50': !schedule.enabled}"
          >
            <template #prepend>
              <VSwitch
                class="mr-4"
                :model-value="schedule.enabled"
                hide-details
                density="compact"
                color="primary"
                :disabled="loading"
                @update:model-value="toggleSchedule(schedule)"
              />
            </template>
            <template #title>
              {{ schedule.name }}
            </template>
            <template #subtitle>
              {{ storageName(schedule.storage_id) }} · {{ $t(schedule.preset === 'full' ? 'Full' : 'Custom') }}
              · {{ schedule.frequency }} {{ schedule.interval }}
              <span v-if="schedule.at_time"> @ {{ schedule.at_time }}</span>
              · {{ $t('Retention') }}: {{ schedule.retention_keep }} / {{ schedule.retention_days }} {{ $t('days') }}
            </template>
            <template #append>
              <VBtn
                icon="mdi-pencil"
                variant="plain"
                density="comfortable"
                @click="openSchedule(schedule)"
              />
              <VBtn
                icon="mdi-trash-can"
                variant="plain"
                density="comfortable"
                color="error"
                @click="deleteSchedule(schedule)"
              />
            </template>
          </VListItem>
        </VList>
        <div
          v-else
          class="text-medium-emphasis mb-3"
        >
          {{ $t('No schedules yet') }}
        </div>
      </template>
    </VCard>

    <VCard
      variant="text"
      class="mt-3"
    >
      <template #title>
        {{ $t('Backup history') }}
      </template>
      <template #append>
        <VBtn
          variant="plain"
          density="comfortable"
          icon="mdi-reload"
          :loading="loadingHistory"
          :disabled="loadingHistory"
          @click="loadHistory"
        />
      </template>
      <template #text>
        <div
          v-if="history.items.length === 0 && !loadingHistory"
          class="text-medium-emphasis"
        >
          {{ $t('No backups yet') }}
        </div>
        <VList
          v-if="history.items.length"
          density="compact"
          border
          rounded
        >
          <VListItem
            v-for="backup in history.items"
            :key="backup.id"
          >
            <template #prepend>
              <VBtn
                :icon="backup.status === 'success' ? 'mdi-check-circle' : (backup.status === 'failed' ? 'mdi-alert-circle' : 'mdi-progress-clock')"
                :color="statusColor(backup.status)"
                variant="plain"
                readonly
                class="opacity-100"
              />
            </template>
            <template #title>
              <div class="d-flex align-center flex-wrap ga-2">
                <span>#{{ backup.id }}</span>
                <VChip
                  size="x-small"
                  :color="statusColor(backup.status)"
                  variant="tonal"
                >
                  {{ $t(backup.status) }}
                </VChip>
                <VChip
                  size="x-small"
                  variant="outlined"
                >
                  {{ $t(backup.trigger) }}
                </VChip>
                <span>{{ storageName(backup.storage_id) }}</span>
              </div>
            </template>
            <template #subtitle>
              <div class="d-flex flex-wrap ga-3 mt-1">
                <span>{{ formatDate(backup.created) }}</span>
                <span>{{ selectionSummary(backup) }}</span>
                <span v-if="backup.size_bytes">{{
                  formatBytes(backup.size_bytes).val
                }} {{ formatBytes(backup.size_bytes).size }}</span>
                <span v-if="backup.duration_ms">{{ backup.duration_ms }} {{ $t('ms') }}</span>
                <span
                  v-if="backup.error"
                  class="text-error"
                >{{ backup.error }}</span>
              </div>
              <VProgressLinear
                v-if="isActive(backup)"
                :model-value="progressPercent(backup) ?? 0"
                :indeterminate="progressPercent(backup) === null"
                color="primary"
                height="4"
                class="mt-1"
              />
              <div v-if="isActive(backup)" class="text-caption mt-1">
                {{ progressText(backup) }}
              </div>
              <VProgressLinear
                v-if="downloadingId === backup.id"
                :model-value="downloadProgress"
                color="primary"
                height="4"
                class="mt-1"
              />
            </template>
            <template #append>
              <VBtn
                v-if="isActive(backup)"
                icon="mdi-stop-circle"
                variant="plain"
                density="comfortable"
                color="error"
                :loading="cancellingId === backup.id"
                :disabled="cancellingId !== null || restoringId !== null || downloadingId !== null"
                @click="cancelBackup(backup)"
              />
              <VBtn
                v-if="backup.status === 'success'"
                icon="mdi-download"
                variant="plain"
                density="comfortable"
                :loading="downloadingId === backup.id"
                :disabled="downloadingId !== null && downloadingId !== backup.id"
                @click="downloadBackup(backup)"
              />
              <VBtn
                v-if="backup.status === 'success'"
                icon="mdi-restore"
                variant="plain"
                density="comfortable"
                color="warning"
                :loading="restoringId === backup.id"
                :disabled="restoringId !== null || downloadingId !== null"
                @click="restoreBackup(backup)"
              />
              <VBtn
                icon="mdi-trash-can"
                variant="plain"
                density="comfortable"
                color="error"
                :loading="deletingId === backup.id"
                :disabled="backup.status === 'running' || backup.status === 'pending'"
                @click="deleteBackup(backup)"
              />
            </template>
          </VListItem>
        </VList>
        <VPagination
          v-if="history.pages > 1"
          v-model="historyParams.page"
          :length="history.pages"
          :total-visible="7"
          class="mt-3"
          @update:model-value="changePage"
        />
      </template>
    </VCard>

    <ModalDialog
      v-model="manualOpen"
      :title="$t('Create backup')"
    >
      <StorageSelect
        v-model="manualModel.storage_id"
        role="backup"
        class="mb-3"
      />
      <div class="mb-2">{{ $t('Backup type') }}</div>
      <VRadioGroup
        v-model="manualModel.preset"
        inline
        class="mb-2"
        @update:model-value="onPresetChange(manualModel)"
      >
        <VRadio
          :label="$t('Full')"
          value="full"
        />
        <VRadio
          :label="$t('Custom')"
          value="custom"
        />
      </VRadioGroup>
      <BackupComponentsSelect
        v-model="manualModel.selection"
        :components="components"
        :preset="manualModel.preset"
      />
      <VSelect
        v-model="manualModel.compression_level"
        :label="$t('Compression level')"
        :items="[1, 3, 5, 9, 15, 19]"
        class="mt-2"
      />
      <template #actions>
        <VBtn
          :text="$t('Start now')"
          :loading="loading"
          :disabled="loading"
          prepend-icon="mdi-play"
          @click="createManual"
        />
      </template>
    </ModalDialog>

    <ModalDialog
      v-model="scheduleOpen"
      :title="scheduleModel.id ? $t('Edit schedule') : $t('Add schedule')"
    >
      <VTextField
        v-model="scheduleModel.name"
        :label="$t('Name')"
        class="mb-3"
      />
      <StorageSelect
        v-model="scheduleModel.storage_id"
        role="backup"
        class="mb-3"
      />
      <div class="mb-2">{{ $t('Backup type') }}</div>
      <VRadioGroup
        v-model="scheduleModel.preset"
        inline
        class="mb-2"
        @update:model-value="onPresetChange(scheduleModel)"
      >
        <VRadio
          :label="$t('Full')"
          value="full"
        />
        <VRadio
          :label="$t('Custom')"
          value="custom"
        />
      </VRadioGroup>
      <BackupComponentsSelect
        v-model="scheduleModel.selection"
        :components="components"
        :preset="scheduleModel.preset"
      />
      <VRow class="mt-2">
        <VCol
          cols="12"
          sm="6"
        >
          <VSelect
            v-model="scheduleModel.frequency"
            :label="$t('Frequency')"
            :items="frequencyItems"
          />
        </VCol>
        <VCol
          v-if="!isWeekday"
          cols="12"
          sm="6"
        >
          <VTextField
            v-model.number="scheduleModel.interval"
            type="number"
            min="1"
            :label="$t('Interval')"
          />
        </VCol>
        <VCol
          v-if="showAtTime"
          cols="12"
          sm="6"
        >
          <VTextField
            v-model="scheduleModel.at_time"
            :label="$t('Time (HH:MM)')"
            placeholder="03:00"
          />
        </VCol>
      </VRow>
      <VRow>
        <VCol
          cols="12"
          sm="4"
        >
          <VSelect
            v-model="scheduleModel.compression_level"
            :label="$t('Compression level')"
            :items="[1, 3, 5, 9, 15, 19]"
          />
        </VCol>
        <VCol
          cols="6"
          sm="4"
        >
          <VTextField
            v-model.number="scheduleModel.retention_keep"
            type="number"
            min="0"
            :label="$t('Keep copies')"
          />
        </VCol>
        <VCol
          cols="6"
          sm="4"
        >
          <VTextField
            v-model.number="scheduleModel.retention_days"
            type="number"
            min="0"
            :label="$t('Keep days')"
          />
        </VCol>
      </VRow>
      <VSwitch
        v-model="scheduleModel.enabled"
        hide-details
        :label="$t('Enabled')"
      />
      <template #actions>
        <VBtn
          :text="$t('Save')"
          :loading="loading"
          :disabled="loading"
          prepend-icon="mdi-content-save"
          @click="saveSchedule"
        />
      </template>
    </ModalDialog>

    <ConfirmationDialog ref="conf"/>
  </div>
</template>

<style scoped>

</style>
