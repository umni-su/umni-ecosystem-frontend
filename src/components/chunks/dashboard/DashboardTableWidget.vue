<script>
import formatBytesValue from '../../../js/helpers/formatBytes.js'

export default {
  name: 'DashboardTableWidget',
  props: {
    data: {
      type: Object,
      default: () => ({})
    }
  },
  computed: {
    columns() {
      return this.data?.columns || []
    },
    rows() {
      return this.data?.rows || []
    }
  },
  methods: {
    formatBytes(value) {
      if (value === null || value === undefined) {
        return '—'
      }
      const formatted = formatBytesValue(value)
      return `${formatted.val} ${formatted.size}`
    },
    formatDatetime(value) {
      if (value === null || value === undefined) {
        return '—'
      }
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) {
        return String(value)
      }
      return date.toLocaleString()
    },
    progressColor(value) {
      const number = Number(value)
      if (Number.isNaN(number)) {
        return 'primary'
      }
      if (number >= 90) {
        return 'error'
      }
      if (number >= 75) {
        return 'warning'
      }
      return 'primary'
    },
    severityColor(value) {
      const text = String(value || '').toLowerCase()
      if (['completed', 'success', 'ok', 'running', 'active', 'online'].includes(text)) {
        return 'success'
      }
      if (['failed', 'error', 'offline', 'cancelled'].includes(text)) {
        return 'error'
      }
      if (['warning', 'pending', 'stopped'].includes(text)) {
        return 'warning'
      }
      return 'default'
    },
    cellValue(row, column) {
      const value = row[column.key]
      if (column.format === 'bytes') {
        return this.formatBytes(value)
      }
      if (column.format === 'datetime') {
        return this.formatDatetime(value)
      }
      if (column.format === 'progress') {
        return value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`
      }
      return value === null || value === undefined || value === '' ? '—' : value
    }
  }
}
</script>

<template>
  <div class="dash-table">
    <div v-if="!rows.length" class="dash-table__empty">
      {{ $t('No data') }}
    </div>
    <div v-else class="dash-table__scroll">
      <table class="dash-table__table">
        <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
          >
            {{ $t(column.label) }}
          </th>
        </tr>
        </thead>
        <tbody>
        <tr
          v-for="(row, rowIndex) in rows"
          :key="rowIndex"
        >
          <td
            v-for="column in columns"
            :key="column.key"
          >
            <VIcon
              v-if="column.format === 'online' && row[column.key] === true"
              icon="mdi-check-circle"
              color="success"
              size="18"
            />
            <VIcon
              v-else-if="column.format === 'online' && row[column.key] === false"
              icon="mdi-close-circle"
              color="error"
              size="18"
            />
            <span v-else-if="column.format === 'online'">—</span>
            <VChip
              v-else-if="column.format === 'severity'"
              size="x-small"
              variant="tonal"
              :color="severityColor(row[column.key])"
            >
              {{ row[column.key] }}
            </VChip>
            <div
              v-else-if="column.format === 'progress'"
              class="dash-table__progress"
            >
              <VProgressLinear
                v-if="row[column.key] !== null && row[column.key] !== undefined"
                :model-value="Number(row[column.key])"
                :color="progressColor(row[column.key])"
                height="6"
                rounded
                class="flex-grow-1"
              />
              <span class="dash-table__progress-text">{{ cellValue(row, column) }}</span>
            </div>
            <span v-else>{{ cellValue(row, column) }}</span>
          </td>
        </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.dash-table {
  height: 100%;
  overflow: hidden;
  padding: 0 12px 10px 12px;
}

.dash-table__empty {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.5;
  font-size: 13px;
}

.dash-table__scroll {
  height: 100%;
  overflow: auto;
}

.dash-table__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.dash-table__table th {
  text-align: left;
  font-weight: 500;
  opacity: 0.55;
  padding: 4px 6px 6px 0;
  white-space: nowrap;
  position: sticky;
  top: 0;
  background: rgb(var(--v-theme-surface));
  z-index: 1;
}

.dash-table__table td {
  padding: 5px 6px 5px 0;
  vertical-align: middle;
  white-space: nowrap;
}

.dash-table__table tbody tr {
  border-top: 1px solid rgba(128, 128, 128, 0.12);
}

.dash-table__progress {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 110px;
}

.dash-table__progress-text {
  font-size: 11px;
  opacity: 0.65;
  min-width: 38px;
  text-align: right;
}
</style>
