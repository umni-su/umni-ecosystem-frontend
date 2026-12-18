export default {
  setZones(state, zones) {
    state.zones = zones
  },
  saveZone(state, zone) {
    const index = state.zones.findIndex(item => item.id === zone.id)
    if (index >= 0) {
      state.zones[index] = zone
    } else {
      state.zones.push(zone)
      state.zones.sort((a, b) => a.name.localeCompare(b.name))
    }
  },
  removeZone(state, id) {
    state.zones = state.zones.filter(item => item.id !== id)
  },
  setVoiceStatus(state, status) {
    state.voiceStatus = status
  }
}
