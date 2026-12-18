import {createRouter, createWebHashHistory} from 'vue-router'
import DashboardPage from '../../components/pages/router/DashboardPage.vue'
import DevicesPage from '../../components/pages/router/DevicesPage.vue'
import DevicePage from '../../components/pages/router/DevicePage.vue'
import SettingsPage from '../../components/pages/router/SettingsPage.vue'
import BaseSettings from '../../components/pages/router/settings/BaseSettings.vue'
import NotificationSettings from '../../components/pages/router/settings/NotificationSettings.vue'
import BackupSettings from '../../components/pages/router/settings/BackupSettings.vue'
import ServicesSettings from '../../components/pages/router/settings/ServicesSettings.vue'
import StorageSettings from '../../components/pages/router/settings/StorageSettings.vue'
import CamerasPage from '../../components/pages/router/CamerasPage.vue'
import CameraPage from '../../components/pages/router/CameraPage.vue'
import PresencePage from '../../components/pages/router/PresencePage.vue'
import PresenceDictionaryPage from '../../components/pages/router/PresenceDictionaryPage.vue'
import CameraEventsPage from '../../components/pages/router/CameraEventsPage.vue'
import CameraEventPage from '../../components/pages/router/CameraEventPage.vue'
import RulesPage from '../../components/pages/router/RulesPage.vue'
import RulePage from '../../components/pages/router/RulePage.vue'
import PluginsSettings from '../../components/pages/router/settings/PluginsSettings.vue'
import LogPage from '../../components/pages/router/system/LogPage.vue'
import UsersSettings from '../../components/pages/router/settings/UsersSettings.vue'
import UserForm from '../../components/pages/router/settings/users/UserForm.vue'
import UsersList from '../../components/pages/router/settings/users/UsersList.vue'
import LocationsSettings from '../../components/pages/router/settings/LocationsSettings.vue'
import LocationForm from '../../components/pages/router/settings/locations/LocationForm.vue'
import LocationsList from '../../components/pages/router/settings/locations/LocationsList.vue'

const routes = [
  {
    path: '/',
    component: DashboardPage,
    name: 'dashboard'
  },
  {
    path: '/devices',
    children: [
      {
        path: '',
        component: DevicesPage,
        name: 'devices'
      },
      {
        path: ':id(\\d+)',
        component: DevicePage,
        name: 'device',
        props: (route) => {
          return {
            ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
          }
        }
      }
    ]
  },
  {
    path: '/system',
    children: [
      {
        path: 'logs',
        component: LogPage,
        name: 'logs'
      }
    ]
  }
  , {
    path: '/cameras',
    children: [
      {
        path: '',
        component: CamerasPage,
        name: 'cameras'
      },
      {
        path: ':id(\\d+)',
        children: [
          {
            path: '',
            component: CameraPage,
            name: 'camera',
            props: (route) => {
              return {
                ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
              }
            }
          },
          {
            path: 'events',
            component: CameraEventsPage,
            name: 'camera-events',
            props: (route) => {
              return {
                ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
              }
            }
          }
        ]
      }
    ]
  },
  {
    path: '/events',
    children: [
      {
        path: ':id(\\d+)',
        name: 'event',
        component: CameraEventPage,
        props: (route) => {
          return {
            ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
          }
        }
      }
    ]
  },
  {
    path: '/presence',
    children: [
      {
        path: '',
        name: 'presence',
        component: PresencePage
      },
      {
        path: 'dictionary',
        name: 'presence-dictionary',
        component: PresenceDictionaryPage
      }
    ]
  },
  {
    path: '/rules',
    children: [
      {
        path: '',
        name: 'rules',
        component: RulesPage
      },
      {
        path: ':id(\\d+)',
        name: 'rule',
        props: (route) => {
          return {
            ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
          }
        },
        component: RulePage
      }
    ]
  },
  {
    path: '/settings',
    component: SettingsPage,
    children: [
      {
        path: 'base',
        name: 'settings',
        component: BaseSettings
      },
      {
        path: 'users',
        component: UsersSettings,
        children: [
          {
            path: '',
            name: 'users',
            component: UsersList
          },
          {
            path: ':id?(\\d+)',
            name: 'user',
            props: (route) => {
              return {
                ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
              }
            },
            component: UserForm
          }
        ]
      },
      {
        path: 'locations',
        component: LocationsSettings,
        children: [
          {
            path: '',
            name: 'locations',
            component: LocationsList
          },
          {
            path: ':id?(\\d+)',
            name: 'location',
            props: (route) => {
              return {
                ...route.params, ...{id: Number.parseInt(route.params.id, 10) || undefined}
              }
            },
            component: LocationForm
          }
        ]
      },
      {
        path: 'services',
        name: 'services',
        component: ServicesSettings
      },
      {
        path: 'storages',
        name: 'storages',
        component: StorageSettings
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: NotificationSettings
      },
      {
        path: 'backup',
        name: 'backup',
        component: BackupSettings
      }
    ]
  },
  {
    path: '/plugins',
    component: SettingsPage,
    children: [
      {
        path: '',
        name: 'plugins',
        component: PluginsSettings
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes // short for `routes: routes`
})

export default router
