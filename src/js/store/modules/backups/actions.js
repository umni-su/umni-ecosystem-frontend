import axios from 'axios'

const API = '/api/'

export default {
  async getComponents({commit}) {
    const res = await axios.get(`${API}backups/components`)
    if (res) {
      commit('setComponents', res.data)
      return res.data
    }
  },
  async getSchedules({commit}) {
    commit('setLoading', true)
    const res = await axios.get(`${API}backups/schedules`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setSchedules', res.data)
      return res.data
    }
  },
  async saveSchedule({commit}, data) {
    commit('setLoading', true)
    const res = data.id
      ? await axios.put(`${API}backups/schedules/${data.id}`, data).finally(() => commit('setLoading', false))
      : await axios.post(`${API}backups/schedules`, data).finally(() => commit('setLoading', false))
    if (res) {
      commit('upsertSchedule', res.data)
      return res.data
    }
  },
  async deleteSchedule({commit}, id) {
    commit('setLoading', true)
    const res = await axios.delete(`${API}backups/schedules/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('removeSchedule', id)
      return res.data
    }
  },
  async getHistory({commit}, params = {page: 1, size: 20}) {
    commit('setLoadingHistory', true)
    const res = await axios.get(`${API}backups`, {params}).finally(() => {
      commit('setLoadingHistory', false)
    })
    if (res) {
      commit('setHistory', res.data)
      return res.data
    }
  },
  async createBackup({dispatch}, data) {
    const res = await axios.post(`${API}backups`, data)
    if (res) {
      await dispatch('getHistory', {page: 1, size: 20})
      return res.data
    }
  },
  async deleteBackup({dispatch}, id) {
    const res = await axios.delete(`${API}backups/${id}`, {params: {remove_file: true}})
    if (res) {
      await dispatch('getHistory')
      return res.data
    }
  },
  async cancelBackup({dispatch}, id) {
    const res = await axios.post(`${API}backups/${id}/cancel`)
    if (res) {
      await dispatch('getHistory')
      return res.data
    }
  },
  async restoreBackup({dispatch}, {id, selection = null}) {
    const res = await axios.post(`${API}backups/${id}/restore`, {
      confirm: true,
      selection
    })
    if (res) {
      await dispatch('getHistory')
      return res.data
    }
  },
  async downloadBackup(_, {backup, onProgress = null}) {
    const chunkSize = 2 * 1024 * 1024
    const parts = []
    let offset = 0
    let total = backup.size_bytes || null
    while (true) {
      const res = await axios.get(`${API}backups/${backup.id}/download`, {
        params: {offset, limit: chunkSize},
        responseType: 'blob'
      })
      const chunk = res.data
      if (!chunk || chunk.size === 0) {
        break
      }
      parts.push(chunk)
      offset += chunk.size
      if (!total) {
        const header = res.headers['content-range']
        if (header) {
          const match = /bytes \d+-\d+\/(\d+)/.exec(header)
          if (match) {
            total = Number.parseInt(match[1], 10)
          }
        }
      }
      if (onProgress && total) {
        onProgress(Math.min(100, Math.round((offset / total) * 100)))
      }
      if (total && offset >= total) {
        break
      }
      if (!total && chunk.size < chunkSize) {
        break
      }
    }
    return new Blob(parts, {type: 'application/octet-stream'})
  }
}
