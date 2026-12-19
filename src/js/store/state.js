export default {
  app: {
    language: null
  },
  chartOptions: {
    backgroundColor: 'transparent',
    grid: {
      left: '50px',
      right: '50px',
      bottom: '30px',
      top: '30px'
    },
    dataZoom: [
      {
        id: 'dataZoomX',
        type: 'inside'
      },
      {
        id: 'dataZoomY',
        type: 'inside'
      }
    ],
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'time'
    },
    yAxis: {
      type: 'value',
      scale: true
    }
  },
  languages: [],
  alarmMode: null,
  alarmState: null,
  securityMode: null,
  configuration: [],
  loading: false,
  interval: 10000,
  authenticated: false,
  installed: false,
  user: null,
  token: localStorage.getItem('token') ?? null,
  title: null,
  theme: localStorage.getItem('theme') ?? 'light',
  fullWidth: false,
  dateFormat: 'DD.MM.YYYY',
  timeFormat: 'HH:mm',
  systemInfo: null,
  uiNotifications: [],
  services: {ready: false, services: []},
  storages: [],
  storageTypes: [],
  cameras: [],
  sensor: null,
  tracker: null,
  playback: {
    date: null,
    seconds: null
  },
  confirmation: {
    show: false,
    options: {}
  },
  flow: {
    dragging: false,
    type: null,
    groupIndex: null,
    ruleIndex: null
  },
  edges: [],
  nodes: [],
  rules: [],
  rule: null,
  selectedNode: null,
  ws: {
    id: null,
    server: null,
    connecting: false,
    connected: true,
    lastMessage: null,
    shouldReconnect: true
  }
}
