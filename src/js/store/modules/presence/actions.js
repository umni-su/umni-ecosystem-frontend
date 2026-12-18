import axios from 'axios'

export default {
  async getZones({commit}) {
    commit('setLoading', true, {root: true})
    const res = await axios.get('/api/presence/zones').finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('setZones', res.data)
      return res.data
    }
  },
  async createZone({commit}, data) {
    commit('setLoading', true, {root: true})
    const res = await axios.post('/api/presence/zones', data).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async updateZone({commit}, data) {
    commit('setLoading', true, {root: true})
    const res = await axios.put(`/api/presence/zones/${data.id}`, data).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async deleteZone({commit}, id) {
    commit('setLoading', true, {root: true})
    const res = await axios.delete(`/api/presence/zones/${id}`).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('removeZone', id)
      return res.data
    }
  },
  async addBinding({commit}, {zoneId, data}) {
    commit('setLoading', true, {root: true})
    const res = await axios.post(`/api/presence/zones/${zoneId}/bindings`, data).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async updateBinding({commit}, {zoneId, bindingId, data}) {
    commit('setLoading', true, {root: true})
    const res = await axios.put(
      `/api/presence/zones/${zoneId}/bindings/${bindingId}`,
      data
    ).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async deleteBinding({commit}, {zoneId, bindingId}) {
    commit('setLoading', true, {root: true})
    const res = await axios.delete(
      `/api/presence/zones/${zoneId}/bindings/${bindingId}`
    ).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async addRule({commit}, {zoneId, data}) {
    commit('setLoading', true, {root: true})
    const res = await axios.post(`/api/presence/zones/${zoneId}/rules`, data).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async updateRule({commit}, {zoneId, ruleId, data}) {
    commit('setLoading', true, {root: true})
    const res = await axios.put(
      `/api/presence/zones/${zoneId}/rules/${ruleId}`,
      data
    ).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async deleteRule({commit}, {zoneId, ruleId}) {
    commit('setLoading', true, {root: true})
    const res = await axios.delete(
      `/api/presence/zones/${zoneId}/rules/${ruleId}`
    ).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async getVoiceStatus({commit}) {
    const res = await axios.get('/api/voice/status')
    if (res) {
      commit('setVoiceStatus', res.data)
      return res.data
    }
  },
  async voiceCommand(_, payload) {
    const res = await axios.post('/api/voice/command', payload)
    return res.data
  }
}
