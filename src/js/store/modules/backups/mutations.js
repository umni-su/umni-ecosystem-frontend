export default {
  setComponents(state, components) {
    state.components = components || []
  },
  setSchedules(state, schedules) {
    state.schedules = schedules || []
  },
  upsertSchedule(state, schedule) {
    const index = state.schedules.findIndex((item) => item.id === schedule.id)
    if (index >= 0) {
      state.schedules.splice(index, 1, schedule)
    } else {
      state.schedules.push(schedule)
    }
  },
  removeSchedule(state, id) {
    state.schedules = state.schedules.filter((item) => item.id !== id)
  },
  setHistory(state, history) {
    state.history = history || {items: [], total: 0, page: 1, size: 20, pages: 0}
  },
  setLoading(state, value) {
    state.loading = value
  },
  setLoadingHistory(state, value) {
    state.loadingHistory = value
  }
}
