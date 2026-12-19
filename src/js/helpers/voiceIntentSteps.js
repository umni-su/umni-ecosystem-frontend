export const STEP_TYPES = [
  {
    value: 'camera.record',
    title: 'Camera recording',
    values: [
      {value: 'off', title: 'Recording off'},
      {value: 'video', title: 'Recording video'},
      {value: 'detection', title: 'Recording detection'}
    ]
  },
  {
    value: 'device.set',
    title: 'Devices',
    values: [
      {value: 'on', title: 'Turn on'},
      {value: 'off', title: 'Turn off'}
    ]
  },
  {
    value: 'presence.mode',
    title: 'Zone mode',
    values: [
      {value: 'observe', title: 'Presence mode observe'},
      {value: 'quiet', title: 'Presence mode quiet'},
      {value: 'assist', title: 'Presence mode assist'}
    ]
  }
]

export const STEP_SCOPES = [
  {value: 'zone', title: 'Scope zone'},
  {value: 'house', title: 'Scope house'}
]

export function stepType(type) {
  return STEP_TYPES.find(item => item.value === type)
}

const CONTROLLABLE_SENSOR_TYPES = ['switch', 'light', 'fan']

export function newStep(type = STEP_TYPES[0].value) {
  return {type, value: stepType(type).values[0].value, scope: 'zone', sensor_id: null}
}

export function sensorItems(devices) {
  return devices.flatMap(device =>
    (device.sensors || [])
      .filter(sensor => sensor.active !== false && CONTROLLABLE_SENSOR_TYPES.includes(sensor.type))
      .map(sensor => ({
        value: sensor.id,
        title: `${device.title || device.name} · ${sensor.visible_name || sensor.name || sensor.identifier}`
      }))
  )
}

export function stepLabel(step, t, sensorTitle = '') {
  const type = stepType(step.type)
  const value = type.values.find(item => item.value === step.value)
  const target = sensorTitle || t(STEP_SCOPES.find(item => item.value === step.scope).title)
  return `${t(type.title)}: ${t(value.title)}, ${target}`
}
