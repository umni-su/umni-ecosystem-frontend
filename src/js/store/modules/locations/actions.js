import axios from 'axios'
import {getBase64Image} from '../../../helpers/resToBase64.js'

export default {
  async getLocations({commit}) {
    commit('setLoading', true, {root: true})
    const res = await axios.get('/api/locations').finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('setLocations', res.data)
      return res.data
    }
  },
  async getLocation({commit}, id) {
    commit('setLoading', true, {root: true})
    const res = await axios.get(`/api/locations/${id}`).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      return res.data
    }
  },
  async createLocation({commit}, data) {
    commit('setLoading', true, {root: true})
    const res = await axios.post('/api/locations', data).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveLocation', res.data)
      return res.data
    }
  },
  async updateLocation({commit}, data) {
    commit('setLoading', true, {root: true})
    const res = await axios.put(`/api/locations/${data.id}`, data).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveLocation', res.data)
      return res.data
    }
  },
  async deleteLocation({commit}, id) {
    commit('setLoading', true, {root: true})
    const res = await axios.delete(`/api/locations/${id}`).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('removeLocation', id)
      return res.data
    }
  },
  async uploadLocationCover({commit}, {id, cover}) {
    const form = new FormData()
    form.append('cover', cover)
    commit('setLoading', true, {root: true})
    const res = await axios.post(`/api/locations/${id}/cover`, form, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }).finally(() => {
      commit('setLoading', false, {root: true})
    })
    if (res) {
      commit('saveLocation', res.data)
      return res.data
    }
  },
  async getLocationCover({rootState}, {id, width}) {
    const res = await fetch(
      `/api/locations/${id}/cover/${width || 600}`,
      {
        headers: {
          Authorization: `Bearer ${rootState.token}`
        }
      })
    if (!res.ok) {
      return null
    }
    return await getBase64Image(res)
  }
}
