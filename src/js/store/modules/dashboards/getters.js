export default {
  getDashboards(state) {
    return state.dashboards
  },
  getCurrentId(state) {
    return state.currentId
  },
  getCurrentDashboard(state) {
    return state.dashboards.find(item => item.id === state.currentId) || null
  },
  getCatalog(state) {
    return state.catalog
  },
  getCatalogMap(state) {
    const map = {}
    for (const item of state.catalog) {
      map[item.type] = item
    }
    return map
  },
  getCanManage(state) {
    return state.canManage
  },
  getWidgetData: (state) => (widgetId) => {
    return state.data[widgetId] || null
  },
  isLoading(state) {
    return state.loading
  }
}
