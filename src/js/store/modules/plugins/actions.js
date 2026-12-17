import axios from 'axios'
import {getBase64Image} from '../../../helpers/resToBase64.js'

export default {
  async getPlugins({commit}, data) {
    commit('setLoading', true)
    const res = await axios.get('/api/plugins').finally(() => {
      commit('setLoading', false)
    })

    if (res) {
      commit('setPlugins', res.data)
      return res.data
    }
  },
  async getStoreCatalog({commit}, refresh = false) {
    commit('setLoading', true)
    const res = await axios.get('/api/plugins/store', {
      params: refresh ? {refresh: true} : {}
    }).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setCatalogList', res.data)
      return res.data
    }
  },
  async refreshStore({commit}) {
    commit('setLoading', true)
    const res = await axios.post('/api/plugins/store/refresh').finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setCatalogList', res.data)
      return res.data
    }
  },
  async installStorePlugin({commit}, {plugin_id, version}) {
    const params = version ? {version} : {}
    const res = await axios.post(`/api/plugins/store/${plugin_id}/install`, null, {params})
    return res.data
  },
  async uploadPlugin({commit}, file) {
    const form = new FormData()
    form.append('file', file)
    const res = await axios.post('/api/plugins/upload', form)
    return res.data
  },
  async deletePlugin({commit}, {id, purge}) {
    const res = await axios.delete(`/api/plugins/${id}`, {
      params: {purge: !!purge}
    })
    return res.data
  },
  async getPluginReadme({commit}, name) {
    const res = await axios.get(`/api/plugins/${name}/readme`)
    return res?.data?.content || ''
  },
  async getPluginSchema({commit}, id) {
    commit('setLoading', true)
    const res = await axios.get(`/api/plugins/${id}/schema`).finally(() => {
      commit('setLoading', false)
    })

    if (res) {
      return res.data
    }
  },
  async savePluginSchema({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(`/api/plugins/${data.id}/schema`, data).finally(() => {
      commit('setLoading', false)
    })

    if (res) {
      return res.data
    }
  },
  async toggleState({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(`/api/plugins/${data.plugin_id}/toggle`, data).finally(() => {
      commit('setLoading', false)
    })

    if (res) {
      return res.data
    }
  },
  async getPluginLogo({state, rootState}, name) {
    const res = await fetch(
      `/api/plugins/${name}/logo`,
      {
        headers: {
          Authorization: `Bearer ${rootState.token}`
        }
      })
    return await getBase64Image(res)
  },
  async scanPluginDevices({state, rootState}, id) {
    const res = await axios.post(`/api/plugins/${id}/scan`)
    if (res) {
      return res.data
    }
  },
  async addPluginDevice({state, rootState}, {id, external_id}) {
    const res = await axios.post(`/api/plugins/${id}/devices`, {external_id})
    if (res) {
      return res.data
    }
  }
}
