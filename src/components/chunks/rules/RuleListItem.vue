<script>
import ConfirmationDialog from '../ConfirmationDialog.vue'
import {createErrorNotification, createSuccessNotification} from '../../../js/helpers/notificationHelper.js'

export default {
  name: 'RuleListItem',
  components: {ConfirmationDialog},
  props: {
    rule:{
      type:Object,
      required:true
    }
  },
  methods:{
    async executeRule(){
      const result = await this.$store.dispatch('executeRule', this.rule.id)
      const ok = result?.outcomes?.every?.(item => item.ok) ?? true
      this.$store.commit(
        'addNotification',
        createSuccessNotification(ok ? this.$t('Rule tested') : this.$t('Rule test has errors'))
      )
    },
    async toggleEnabled(enabled) {
      const res = await this.$store.dispatch('updateRuleMeta', {
        id: this.rule.id,
        enabled
      })
      if (res) {
        this.$store.commit('addNotification', createSuccessNotification(this.$t('Saved')))
      }
    },
    async deleteRule(){
      const ok = await this.$refs.confirm.show({
        title: this.$t('Delete area'),
        message: this.$t('Rule will be deleted'),
        okText: this.$t('Delete'),
        okIcon: 'mdi-trash-can'
      }).catch(e=>{
        this.$store.commit('addNotification', createErrorNotification(e.response.data.detail))
      })
      if(ok){
        const res = await this.$store.dispatch('deleteRule', this.rule.id)
        if(res){
          this.$store.commit('addNotification', createSuccessNotification(res.data.message))
        }
      }
    }
  }
}
</script>

<template>
  <VListItem
    :to="{name:'rule',params:{id: this.rule.id}}"
    :value="rule.id"
    :title="rule.name"
    :subtitle="rule.description"
  >
    <template #prepend>
      <VIcon
        icon="mdi-circle"
        :color="rule.enabled ? 'success' : 'error'"
      />
    </template>
    <template #append>
      <VSwitch
        :model-value="rule.enabled"
        color="success"
        density="compact"
        hide-details
        class="mr-2"
        @click.prevent.stop
        @update:model-value="toggleEnabled"
      />
      <VBtn
        color="primary"
        icon="mdi-play"
        variant="text"
        density="comfortable"
        :title="$t('Test rule')"
        @click.prevent.stop="executeRule"
      />
      <VBtn
        color="secondary"
        icon="mdi-map-marker-path"
        variant="text"
        density="comfortable"
      />
      <VBtn
        color="error"
        icon="mdi-trash-can"
        variant="text"
        density="comfortable"
        @click.stop="deleteRule"
      />
    </template>
    <template #default>
      <ConfirmationDialog ref="confirm"/>
    </template>
  </VListItem>
</template>

<style scoped>

</style>