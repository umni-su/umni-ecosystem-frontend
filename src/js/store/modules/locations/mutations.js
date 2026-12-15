export default {
  setLocations(state, locations) {
    state.locations = locations
  },
  saveLocation(state, location) {
    const index = state.locations.findIndex(item => item.id === location.id)
    if (index >= 0) {
      state.locations[index] = location
    } else {
      state.locations.push(location)
    }
  },
  removeLocation(state, id) {
    state.locations = state.locations.filter(item => item.id !== id)
  }
}
