const storageIcons = {
  local: 'mdi-harddisk',
  nfs: 'mdi-server-network',
  s3: 'mdi-cloud-outline',
  ftp: 'mdi-server'
}

export function storageIcon(type) {
  return storageIcons[type] || 'mdi-harddisk'
}

export function storageSubtitle(storage) {
  if (storage.path) {
    return storage.path
  }
  const options = storage.options || {}
  if (options.bucket) {
    return `${options.bucket}${options.prefix ? '/' + options.prefix : ''}`
  }
  if (options.host) {
    return options.host
  }
  return storage.type || 'local'
}

export function storageTypeName(types, type) {
  const found = (types || []).find((item) => item.type === type)
  return found ? found.name : type
}
