export default {
  isLoading(state) {
    return state.isLoading
  },
  getPlugins: (state) => {
    return state.pluginsList
  },
  getCatalog: (state) => {
    return state.catalogList
  },
  pluginById: (state) => (id) => {
    return state.pluginsList.find(plugin => plugin.id === id)
  }
}