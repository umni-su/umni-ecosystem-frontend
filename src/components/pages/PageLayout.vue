<script>
import ThemeSwitcher from '../../components/chunks/ThemeSwitcher.vue'
import UmniLogo from '../../components/chunks/UmniLogo.vue'
import LeftMenu from '../../components/chunks/LeftMenu.vue'
import NotificationsPanel from '../../components/chunks/NotificationsPanel.vue'
import PageTitle from '../../components/chunks/PageTitle.vue'
import UserMenu from '../../components/chunks/UserMenu.vue'
import ScanDeviceModal from '../chunks/device/ScanDeviceModal.vue'

export default {
  name: 'PageLayout',
  components: {
    ScanDeviceModal,
    UserMenu,
    PageTitle,
    NotificationsPanel,
    LeftMenu,
    UmniLogo,
    ThemeSwitcher
  },
  data() {
    return {
      opened: true,
      rail: true
    }
  },
  computed: {
    user() {
      return this.$store.getters['getUser']
    },
    theme() {
      return this.$store.getters['getTheme']
    },
    lastMessage() {
      return this.$store.getters['getWsLastMessage']
    },
    isFullWidth() {
      return this.$store.getters['isFullWidth']
    },
    appBarColor() {
      if (!this.opened) {
        return 'primary'
      }
      return this.theme === 'light' ? 'white' : 'grey-darken-4'
    }
  },
  watch: {
    lastMessage: {
      handler(message) {
        if (message?.topic === 'alarm.state' && message?.state) {
          this.$store.commit('setAlarmState', message.state)
        }
      },
      deep: true
    }
  },
  mounted() {
    this.$store.dispatch('wsConnect')
  },
  unmounted() {
    this.$store.dispatch('wsDisconnect')
  },
  async created() {
    await this.getAlarmSecurityStates()
    await this.$store.dispatch('getStorages')
  },
  methods: {
    async getAlarmSecurityStates() {
      try {
        await this.$store.dispatch('getAlarmState')
      } catch (e) {
        console.error(e)
      }
      const res = await this.$store.dispatch('getConfigurationStateByValues', [
        'app.mode_security'
      ])
      if (res) {
        const security = res.data?.find(c => c.key === 'app.mode_security')
        this.$store.commit('setSecurityMode', security?.value)
      }
    }
  }
}
</script>

<template>
  <VSheet
    class="fill-height"
    rounded="0"
    :color="theme === 'light' ? 'blue-grey-lighten-5' : 'black'"
  >
    <VNavigationDrawer
      v-model="opened"
      border="0"
      :permanent="rail"
      rail-width="60"
      :rail="rail"
      rounded="0"
      :color="theme === 'light' ? 'primary' : 'primary-darken'"
    >
      <LeftMenu/>
      <template #prepend>
        <VBtn
          size="large"
          width="100%"
          block
          rounded="0"
          class="mb-4 mt-4"
          color="transparent"
          :active="false"
          @click="rail = !rail"
        >
          <UmniLogo :width="44"/>
        </VBtn>
      </template>
      <template #append>
        <VList>
          <VListItem
            block
            prepend-icon="mdi-cog"
            :title="$t('Settings')"
            :to="{name: 'settings'}"
          />
        </VList>
      </template>
    </VNavigationDrawer>
    <VAppBar
      scroll-behavior="elevate"
      class="px-2 border-b"
      rounded="0"
      height="70"
      :color="appBarColor"
    >
      <template #prepend>
        <VBtn
          density="comfortable"
          :icon="opened ? 'mdi-backburger' : 'mdi-menu-close'"
          color="default"
          @click="opened = !opened"
        />
        <VBtn
          density="comfortable"
          class="ml-2"
          icon="mdi-arrow-left"
          color="default"
          @click="$router.go(-1)"
        />
        <VBtn
          density="comfortable"
          class="ml-2"
          icon="mdi-arrow-right"
          color="default"
          @click="$router.forward()"
        />
      </template>
      <template #title>
        <PageTitle/>
      </template>
      <template #append>
        <NotificationsPanel/>
        <ThemeSwitcher
          density="comfortable"
          class="mr-2"
        />
        <UserMenu :color="opened ? 'primary' : 'white'"/>
      </template>
    </VAppBar>
    <VMain class="fill-height">
      <VSheet
        ref="page"
        color="transparent"
        rounded="0"
        class="overflow-hidden fill-height position-relative"
        full-height
      >
        <VSheet
          color="transparent"
          :max-width="isFullWidth ? 'none' : 1200"
          class="mx-auto pa-4 fill-height"
        >
          <RouterView/>
        </VSheet>
      </VSheet>
    </VMain>
    <ScanDeviceModal/>
  </VSheet>
</template>

<style scoped>

</style>
