import axios from 'axios'
import {getBase64Image} from '../helpers/resToBase64.js'
import state from './state.js'
import store from './store.js'

window.axios = axios
window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest'
window.axios.defaults.headers.common['Authorization'] = 'Bearer ' + localStorage.getItem('token')

axios.interceptors.response.use(function (response) {
  if (response.headers['x-auth-token']) {
    localStorage.setItem('token', response.headers['x-auth-token'])
    state.token = response.headers['x-auth-token']
    window.axios.defaults.headers.common['Authorization'] = 'Bearer ' + response.headers['x-auth-token']
  }
  if (response.headers['x-refresh-token']) {
    localStorage.setItem('token', response.headers['x-refresh-token'])
    state.token = response.headers['x-refresh-token']
    window.axios.defaults.headers.common['Authorization'] = 'Bearer ' + response.headers['x-refresh-token']
  }
  return response
}, function (error) {
  if (error.response.status === 401) {
    store.commit('logout')
  }
  // Any status codes that falls outside the range of 2xx cause this function to trigger
  // Do something with response error
  return Promise.reject(error)
})

const API = '/api/'

export default {
  async init() {
    const url = `${API}init`
    const res = await axios.get(url)
    return res.data
  },
  /** INSTALL **/
  async checkMqttConnection(_, data) {
    const res = await axios.post(`${API}install/check/mqtt`, data)
    if (res) {
      return res.data
    }
  },
  async install({commit}, {account, mqtt}) {
    const res = await axios.post(`${API}install`, {account, mqtt})
    if (res) {
      commit('setInstalled', res.data.success)
      commit('setAuthenticated', false)
      commit('setUser', null)
      commit('setToken', null)
      return res.data
    }
  },

  async getSystemInfo({commit}) {
    const res = await axios.get(`${API}systeminfo`)
    if (res) {
      commit('setSystemInfo', res.data)
      return res.data
    }
  },

  /** AUTHENTICATION **/
  async checkAuth({commit}) {
    const url = `${API}auth/check`
    const res = await axios.get(url)
      .catch(e => {
        // e.response отсутствует при сетевой ошибке/аборте запроса
        const status = e.response?.status
        if (status === 401) {
          commit('setInstalled', true)
        } else if (status === 423) {
          console.log('Ecosystem started successfully, but not installed')
          commit('setInstalled', false)
        }
        commit('setAuthenticated', false)
        commit('setUser', null)
        commit('setToken', null)
        return Promise.reject(status)
      })
    if (res) {
      if (!res.data?.installed) {
        commit('setAuthenticated', false)
        commit('setInstalled', false)
        commit('setUser', null)
      } else {
        commit('setInstalled', res?.data?.installed)
        commit('setAuthenticated', res?.data?.authenticated)
        commit('setUser', res?.data?.user)
      }
    }
  },
  async logIn({commit}, {username, password}) {
    commit('setLoading', true)
    const params = new URLSearchParams()
    params.append('username', username)
    params.append('password', password)
    const res = await axios.post(`${API}auth/login`, params, {
      'Content-Type': 'application/x-www-form-urlencoded'
    }).finally(() => {
      commit('setLoading', false)
    })
    if (res.status === 200) {
      commit('setAuthenticated', true)
      commit('setToken', res.data.access_token)
      commit('setUser', res.data.user)
      return res.data
    }
  },
  async logOut({commit}) {
    commit('setLoading', true)
    const res = await axios.get(`${API}auth/logout`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setAuthenticated', false)
      commit('setUser', null)
      commit('setToken', null)
    }
  },
  /** WEBSOCKETS**/
  wsConnect({commit, state}) {
    if (state.ws.server === null && state.ws.shouldReconnect) {
      const token = state.token
      const url = `${document.location.protocol}//${document.location.host}/api/ws/notifications?token=${token}`

      const connect = () => {
        state.ws.server = new WebSocket(url)

        state.ws.server.onopen = () => {
          console.log('Connection opened')
          state.ws.connecting = false
          state.ws.connected = true
        }

        state.ws.server.onerror = ws => {
          console.log('Error raised', ws)
          state.ws.connecting = false
          state.ws.connected = false
        }

        state.ws.server.onmessage = (message) => {
          try {
            message = JSON.parse(message.data)
          } catch (e) {
            message = message.data
            console.error(e)
          }
          commit('setWsLastMessage', message)
        }

        state.ws.server.onclose = (e) => {
          console.log('Connection was closed', e)
          state.ws.connecting = false
          state.ws.connected = false
          state.ws.server = null

          // Переподключение только если флаг разрешает
          if (state.ws.shouldReconnect && state.token) {
            setTimeout(() => {
              connect()
            }, 3000)
          }
        }
      }

      connect()
    }
  },
  wsDisconnect({commit, state}) {
    // Устанавливаем флаг, что отключаемся преднамеренно
    state.ws.shouldReconnect = false

    if (state.ws.server !== null) {
      state.ws.server.close()
      state.ws.server = null
      state.ws.connecting = false
      state.ws.connected = false
      state.ws.lastMessage = null
    }

    // Сбрасываем флаг через небольшую задержку, чтобы можно было переподключиться при следующем монтировании
    setTimeout(() => {
      state.ws.shouldReconnect = true
    }, 500)
  },
  /** HISTORY **/
  async getSensorHistory(_, data) {
    const res = await axios.post(`${API}sensors/${data.id}/history`, data)
    if (res) {
      return res.data
    }
  },
  /** SETTINGS **/
  async getConfiguration({commit}) {
    commit('setLoading', true)
    const res = await axios.get(`${API}configuration`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setConfiguration', res.data)
      return res.data
    }
  },
  async getConfigurationStateByValues({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(`${API}configuration/state`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },
  async saveConfigurationGroup({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(`${API}configuration`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setConfiguration', res.data)
      return res.data
    }
  },
  async getAvailableLanguages({commit}, data) {
    const res = await axios.get(`${API}configuration/lang`, data)
    if (res) {
      commit('setAvailableLanguages', res.data)
      const currentLanguage = res.data.find(l => l.selected === true).key
      if (currentLanguage === null || currentLanguage === undefined) {
        commit('setCurrentLanguage', 'en')
      } else {
        commit('setCurrentLanguage', currentLanguage)
      }
      return res.data
    }
  },
  async getTranslationsForLang({_}, locale) {
    const translation = await axios.get(`${API}configuration/lang/${locale}`)
    if (translation) {
      return translation.data
    }
  },

  /** SENSORS */


  /**
     * SERVICES
     */
  async getServices({commit}, data) {
    commit('setLoading', true)
    const res = await axios.get(`${API}services`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setServices', res.data)
      return res.data
    }
  },
  async stopService({commit}, name) {
    commit('setLoading', true)
    const res = await axios.post(`${API}services/${name}/stop`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },
  async startService({commit}, name) {
    commit('setLoading', true)
    const res = await axios.post(`${API}services/${name}/start`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },
  async restartService({commit}, name) {
    commit('setLoading', true)
    const res = await axios.post(`${API}services/${name}/restart`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  /**
     * STORAGES
     */
  async getStorages({commit}) {
    commit('setLoading', true)
    const res = await axios.get(`${API}storages`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setStorages', res.data)
      return res.data
    }
  },
  async getStorageTypes({commit}) {
    const res = await axios.get(`${API}storages/types`)
    if (res) {
      commit('setStorageTypes', res.data)
      return res.data
    }
  },
  async addStorage({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(`${API}storages`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addStorage', res.data)
      return res.data
    }
  },
  async updateStorage({commit}, data) {
    commit('setLoading', true)
    const res = await axios.put(`${API}storages/${data.id}`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addStorage', res.data)
      return res.data
    }
  },
  async deleteStorage({commit}, id) {
    commit('setLoading', true)
    const res = await axios.delete(`${API}storages/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('removeStorage', id)
      return res.data
    }
  },
  /**
     * CAMERAS
     */
  async getCameras({commit}) {
    commit('setLoading', true)
    const res = await axios.get(`${API}cameras`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setCameras', res.data)
      return res.data
    }
  },
  async getCameraStreams() {
    const res = await axios.get(`${API}cameras/streams`)
    return res ? res.data : []
  },
  async getCameraMetricsHistory(_, {id, minutes = 10}) {
    const res = await axios.get(`${API}cameras/${id}/metrics/history`, {
      params: {minutes}
    })
    return res ? res.data : []
  },
  async getCamera({commit}, id) {
    commit('setLoading', true)
    const res = await axios.get(`${API}cameras/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },
  async addCamera({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(`${API}cameras`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addCamera', res.data)
      return res.data
    }
  },
  async updateCamera({commit}, data) {
    commit('setLoading', true)
    const res = await axios.put(`${API}cameras/${data.id}`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addCamera', res.data)
      return res.data
    }
  },
  async deleteCamera({commit}, id) {
    commit('setLoading', true)
    const res = await axios.delete(`${API}cameras/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('removeCamera', id)
      return res.data
    }
  },
  async getCameraCover({state}, {id}) {
    const res = await fetch(
      `/api/cameras/${id}/cover`,
      {
        headers: {
          Authorization: `Bearer ${state.token}`
        }
      })
    return await getBase64Image(res)
  },

  async saveCameraAreas({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(
      `/api/cameras/${data.id}/areas`,
      data.areas
    ).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async deleteCameraArea(_, data) {
    const res = await axios.delete(`/api/cameras/${data.camera_id}/areas/${data.area_id}`)
    if (res) {
      return res.data
    }
  },

  async getCameraEvent({commit}, id) {
    commit('setLoading', true)
    const res = await axios.get(`/api/events/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async deleteCameraEvent({commit}, id) {
    commit('setLoading', true)
    const res = await axios.delete(`/api/events/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },
  async getCameraEvents({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(
      `/api/cameras/${data.id}/events`,
      data
    ).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async getCameraTimeline({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post(
      `/api/cameras/${data.id}/timeline`,
      data
    ).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async getCameraEventScreenshot({state}, {id, type}) {
    const res = await fetch(
      `/api/cameras/events/${id}/${type}`,
      {
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${state.token}`
        }
      })
    if (!res.ok) {
      throw new Error(`Screenshot request failed: ${res.status}`)
    }
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.startsWith('image/')) {
      throw new Error(`Unexpected screenshot content-type: ${contentType}`)
    }
    return await getBase64Image(res)
  },

  async getEventStream({state}, id) {
    const response = await axios.get(`/api/events/${id}/play`, {
      headers: {
        'Authorization': `Bearer ${state.token}`
      },
      responseType: 'blob'
    })
    if (response) {
      return response.data
    }
  },

  /** ALARM **/

  async getAlarmState({commit}) {
    const res = await axios.get(`${API}alarm`)
    if (res) {
      commit('setAlarmState', res.data)
      return res.data
    }
  },

  async armAlarm({commit}) {
    const res = await axios.post(`${API}alarm/arm`)
    if (res) {
      commit('setAlarmState', res.data)
      return res.data
    }
  },

  async disarmAlarm({commit}) {
    const res = await axios.post(`${API}alarm/disarm`)
    if (res) {
      commit('setAlarmState', res.data)
      return res.data
    }
  },

  async triggerAlarm({commit}) {
    const res = await axios.post(`${API}alarm/trigger`)
    if (res) {
      commit('setAlarmState', res.data)
      return res.data
    }
  },

  async resetAlarm({commit}) {
    const res = await axios.post(`${API}alarm/reset`)
    if (res) {
      commit('setAlarmState', res.data)
      return res.data
    }
  },

  /** RULES **/

  async getRules({commit}) {
    commit('setLoading', true)
    const res = await axios.get('/api/rules').finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setRules', res.data)
      return res.data
    }
  },

  async getRule({commit}, id) {
    commit('setLoading', true)
    const res = await axios.get(`/api/rules/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('setActiveRule', res.data)
      return res.data
    }
  },

  async addRule({commit}, data) {
    commit('setLoading', true)
    const res = await axios.post('/api/rules', data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addRule', res.data)
      return res.data
    }
  },

  async updateRule({commit}, {id, nodes, edges}) {
    commit('setLoading', true)
    const res = await axios.put(`/api/rules/${id}/graph`, {nodes, edges}).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addRule', res.data)
      return res.data
    }
  },

  async updateRuleMeta({commit}, {id, ...data}) {
    commit('setLoading', true)
    const res = await axios.patch(`/api/rules/${id}`, data).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('addRule', res.data)
      return res.data
    }
  },

  async deleteRule({commit}, id) {
    commit('setLoading', true)
    const res = await axios.delete(`${API}rules/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      commit('removeRule', id)
      return res.data
    }
  },

  async getRuleNode({commit}, id) {
    commit('setLoading', true)
    const res = await axios.get(`/api/rules/nodes/${id}`).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async getRuleNodeList({commit}, {id, filter}) {
    commit('setLoading', true)
    const res = await axios.post(`/api/rules/nodes/${id}/list`, filter).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async executeRule({commit}, payload) {
    const id = typeof payload === 'object' ? payload.id : payload
    const dryRun = typeof payload === 'object' ? (payload.dry_run ?? true) : true
    commit('setLoading', true)
    const res = await axios.post(`/api/rules/${id}/test`, {dry_run: dryRun}).finally(() => {
      commit('setLoading', false)
    })
    if (res) {
      return res.data
    }
  },

  async getRuleExecutions(_, {id, limit = 50, offset = 0}) {
    const res = await axios.get(`/api/rules/${id}/executions`, {
      params: {limit, offset}
    })
    if (res) {
      return res.data
    }
  },

  async getConditionsList({commit}) {
    const res = await axios.get('/api/rules/conditions/list')
    if (res) {
      return res.data
    }
  },
  async getConditionsEntities({commit}, filter) {
    const res = await axios.post('/api/rules/conditions/entities', filter.filter)
    if (res) {
      return res.data
    }
  }
}
