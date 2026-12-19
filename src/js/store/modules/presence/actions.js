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
  },
  async getVoiceIntents({commit}) {
    const res = await axios.get('/api/voice/intents')
    if (res) {
      commit('setIntents', res.data)
      return res.data
    }
  },
  async updateVoiceIntent({commit}, {intentId, enabled}) {
    const res = await axios.put(`/api/voice/intents/${intentId}`, {enabled})
    if (res) {
      commit('saveIntent', res.data)
      return res.data
    }
  },
  async createVoiceIntent({dispatch}, {phrases, ...payload}) {
    const res = await axios.post('/api/voice/intents', payload)
    const intent = res.data
    try {
      for (const phrase of phrases) {
        await axios.post('/api/voice/phrases', {intent_id: intent.id, phrase, enabled: true})
      }
    } finally {
      await dispatch('getVoiceIntents')
    }
    return intent
  },
  async updateVoiceIntentConfig({commit}, {intentId, payload}) {
    const res = await axios.put(`/api/voice/intents/${intentId}/config`, payload)
    if (res) {
      commit('saveIntent', res.data)
      return res.data
    }
  },
  async deleteVoiceIntent({commit}, intentId) {
    const res = await axios.delete(`/api/voice/intents/${intentId}`)
    if (res) {
      commit('removeIntent', intentId)
      return res.data
    }
  },
  async createVoicePhrase({commit}, {intentId, phrase}) {
    const res = await axios.post('/api/voice/phrases', {
      intent_id: intentId,
      phrase,
      enabled: true
    })
    if (res) {
      commit('savePhrase', res.data)
      return res.data
    }
  },
  async updateVoicePhrase({commit}, {phraseId, phrase, enabled}) {
    const res = await axios.put(`/api/voice/phrases/${phraseId}`, {phrase, enabled})
    if (res) {
      commit('savePhrase', res.data)
      return res.data
    }
  },
  async deleteVoicePhrase({commit}, phraseId) {
    const res = await axios.delete(`/api/voice/phrases/${phraseId}`)
    if (res) {
      commit('removePhrase', phraseId)
      return res.data
    }
  },
  async resetVoiceDictionary({commit}) {
    const res = await axios.post('/api/voice/phrases/reset')
    if (res) {
      commit('setIntents', res.data)
      return res.data
    }
  },
  async addZoneAlias({commit}, {zoneId, alias}) {
    const res = await axios.post(`/api/presence/zones/${zoneId}/aliases`, {alias})
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async updateZoneAlias({commit}, {zoneId, aliasId, alias}) {
    const res = await axios.put(
      `/api/presence/zones/${zoneId}/aliases/${aliasId}`,
      {alias}
    )
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  },
  async deleteZoneAlias({commit}, {zoneId, aliasId}) {
    const res = await axios.delete(`/api/presence/zones/${zoneId}/aliases/${aliasId}`)
    if (res) {
      commit('saveZone', res.data)
      return res.data
    }
  }
}
