import axios from 'axios'

const API = '/api/'

export default {
  async loadDashboards({commit, state}) {
    commit('setLoading', true)
    const res = await axios.get(`${API}dashboards`).finally(() => {
      commit('setLoading', false)
    })
    const dashboards = res.data || []
    commit('setDashboards', dashboards)
    if (!state.currentId || !dashboards.some(item => item.id === state.currentId)) {
      const preferred = dashboards.find(item => item.is_default) || dashboards[0]
      commit('setCurrentId', preferred ? preferred.id : null)
    }
    return dashboards
  },
  setCurrentDashboard({commit}, id) {
    commit('setCurrentId', id)
  },
  async loadCatalog({commit}) {
    const res = await axios.get(`${API}dashboards/catalog`)
    commit('setCatalog', res.data || {widgets: [], can_manage: false})
    return res.data
  },
  async loadData({commit}, {dashboard_id, widget_ids}) {
    const res = await axios.post(`${API}dashboards/${dashboard_id}/data`, {
      widget_ids: widget_ids || null
    })
    commit('setData', res.data || [])
    return res.data
  },
  async createWidget({commit}, {dashboard_id, model}) {
    const res = await axios.post(`${API}dashboards/${dashboard_id}/widgets`, model)
    commit('setDashboard', res.data)
    return res.data
  },
  async updateWidget({commit}, {dashboard_id, widget_id, model}) {
    const res = await axios.put(`${API}dashboards/${dashboard_id}/widgets/${widget_id}`, model)
    commit('setDashboard', res.data)
    return res.data
  },
  async deleteWidget({commit}, {dashboard_id, widget_id}) {
    const res = await axios.delete(`${API}dashboards/${dashboard_id}/widgets/${widget_id}`)
    commit('setDashboard', res.data)
    return res.data
  },
  async saveLayout({commit}, {dashboard_id, items}) {
    const res = await axios.put(`${API}dashboards/${dashboard_id}/layout`, items)
    commit('setDashboard', res.data)
    return res.data
  },
  async createDashboard({commit}, model) {
    const res = await axios.post(`${API}dashboards`, model)
    commit('setDashboard', res.data)
    commit('setCurrentId', res.data.id)
    return res.data
  },
  async updateDashboard({commit}, {id, model}) {
    const res = await axios.put(`${API}dashboards/${id}`, model)
    commit('setDashboard', res.data)
    return res.data
  },
  async deleteDashboard({commit}, id) {
    const res = await axios.delete(`${API}dashboards/${id}`)
    commit('removeDashboard', id)
    return res.data
  },
  clearData({commit}) {
    commit('clearData')
  }
}
