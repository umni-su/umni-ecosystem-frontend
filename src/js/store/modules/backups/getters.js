export default {
  getComponents(state) {
    return state.components
  },
  getSchedules(state) {
    return state.schedules
  },
  getHistory(state) {
    return state.history
  },
  isLoading(state) {
    return state.loading
  },
  isLoadingHistory(state) {
    return state.loadingHistory
  }
}
