const ruleTypes = {
  triggers: {
    camera: [
      'camera.motion.start',
      'camera.motion.end',
      'cameras.online',
      'cameras.offline'
    ],
    device: [
      'sensors.changes.state',
      'devices.changes.state',
      'devices.online',
      'devices.offline'
    ]
  }
}
export function isCameraTrigger(trigger) {
  return ruleTypes.triggers.camera.indexOf(trigger) > -1
}
export function isDeviceTrigger(trigger) {
  return ruleTypes.triggers.device.indexOf(trigger) > -1
}
