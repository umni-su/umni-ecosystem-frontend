export default {
  setLoading(state, loading) {
    state.loading = loading
  },
  setDashboards(state, dashboards) {
    state.dashboards = dashboards
  },
  setCurrentId(state, id) {
    state.currentId = id
    state.data = {}
  },
  setDashboard(state, dashboard) {
    const index = state.dashboards.findIndex(item => item.id === dashboard.id)
    if (index > -1) {
      state.dashboards.splice(index, 1, dashboard)
    } else {
      state.dashboards.push(dashboard)
    }
  },
  removeDashboard(state, id) {
    state.dashboards = state.dashboards.filter(item => item.id !== id)
    if (state.currentId === id) {
      state.currentId = state.dashboards.length ? state.dashboards[0].id : null
      state.data = {}
    }
  },
  setCatalog(state, {widgets, can_manage}) {
    state.catalog = widgets || []
    state.canManage = !!can_manage
  },
  setData(state, payloads) {
    const next = {...state.data}
    for (const payload of payloads || []) {
      next[payload.widget_id] = payload
    }
    state.data = next
  },
  clearData(state) {
    state.data = {}
  }
}
