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
  },
  setIntents(state, intents) {
    state.intents = intents
  },
  saveIntent(state, intent) {
    const index = state.intents.findIndex(item => item.id === intent.id)
    if (index >= 0) {
      state.intents[index] = intent
    }
  },
  removeIntent(state, intentId) {
    state.intents = state.intents.filter(item => item.id !== intentId)
  },
  savePhrase(state, phrase) {
    for (const intent of state.intents) {
      const index = (intent.phrases || []).findIndex(item => item.id === phrase.id)
      if (index >= 0) {
        intent.phrases[index] = phrase
        return
      }
      if (intent.id === phrase.intent_id) {
        if (!intent.phrases) intent.phrases = []
        intent.phrases.push(phrase)
        return
      }
    }
  },
  removePhrase(state, phraseId) {
    for (const intent of state.intents) {
      if (intent.phrases) {
        intent.phrases = intent.phrases.filter(item => item.id !== phraseId)
      }
    }
  }
}
