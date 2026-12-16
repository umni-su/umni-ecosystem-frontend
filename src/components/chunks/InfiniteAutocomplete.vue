<script>
export default {
  name: 'InfiniteAutocomplete',
  props: {
    icon: {
      type: String,
      default: 'mdi-magnify'
    },
    storeAction: {
      type: String,
      required: true
    },
    storeActionOptions: {
      type: Object,
      default: {}
    },
    storeFilterOptions: {
      type: Object,
      default: {}
    },
    placeholder: {
      type: String,
      default: null
    },
    modelValue: {
      type: Array,
      default: []
    }
  },
  emits: [
    'load',
    'update-term',
    'update:model-value'
  ],
  data() {
    return {
      response: null,
      responseList: [],
      opened: false,
      items: [],
      page: 1,
      size: 25,
      term: null
    }
  },
  computed: {
    label() {
      if (this.placeholder === null) {
        return this.$t('Type a text')
      }
    },
    filter() {
      return {
        page: this.page,
        size: this.size,
        term: this.term
      }
    }
  },
  watch: {
    async term() {
      this.page = 1
      this.responseList = []
      await this.gePaginated()
    },
    items: {
      deep: true,
      handler(val) {
        this.$emit('update:model-value', val)
      }
    },
    modelValue(val) {
      this.items = val
    }
  },
  mounted() {
    //this.$emit('update:model-value', [])
    this.items = this.modelValue
  },
  methods: {
    addEntity(item) {
      const index = this.items.findIndex(v => v.id === item.id)
      if (index > -1) {
        this.items[index] = item
      } else {
        this.items.push(item)
      }
    },
    deleteEntity(item) {
      this.$nextTick(() => {
        console.log(item)
        this.items = this.items.filter(v => v.id !== item.id)
        console.log(this.items)
      })
    },
    async gePaginated() {
      let paginatedResponse = null
      try {
        paginatedResponse = await this.$store.dispatch(this.storeAction, {
          ...this.storeActionOptions,
          ...{
            filter: {...this.filter, ...this.storeFilterOptions}
          }
        })
      } catch (e) {
        console.error(e)
      }
      const items = Array.isArray(paginatedResponse?.items) ? paginatedResponse.items : []
      this.response = {
        items,
        total: paginatedResponse?.total ?? items.length,
        page: paginatedResponse?.page ?? this.page,
        size: paginatedResponse?.size ?? this.size,
        pages: paginatedResponse?.pages ?? 1
      }
      this.responseList = [
        ...this.responseList,
        ...items
      ]
    },
    async onLoad({done}) {
      await this.gePaginated()
      const count = this.response?.items?.length ?? 0
      if (count === 0) {
        return done('empty')
      }
      this.page = this.page + 1
      return done('ok')
    }
  }
}
</script>

<template>
  <VMenu
    v-model="opened"
    :close-on-content-click="false"
  >
    <template #activator="{props}">
      <slot name="input">
        <VTextField
          autocomplete="off"
          v-bind="props"
          v-model="term"
          class="mt-4"
          :label="label"
          :prepend-inner-icon="icon"
          @keyup="opened = true"
          @update:model-value="$emit('update-term', $event)"
        />
        <VChip
          v-for="item in items"
          :key="item.id"
          rounded="pill"
          color="default"
          variant="tonal"
          class="mt-2 mr-2 px-0"
          :prepend-icon="item.icon"
        >
          <template #default>
            <VTooltip
              v-if="item.parent"
              open-on-hover
            >
              <template #activator="{props}">
                <div v-bind="props">
                  {{ `${item.name} (${item.id})` }}
                </div>
              </template>
              ID {{ item.parent.id }}: {{ item.parent.title }}, {{ item.parent.name }}
            </VTooltip>
            <div v-else>{{ `${item.name} (${item.id})` }}</div>
          </template>
          <template #append>
            <VBtn
              color="error"
              rounded="pill"
              variant="text"
              icon="mdi-trash-can"
              density="comfortable"
              @click="deleteEntity(item)"
            />
          </template>
          <template #prepend>
            <VBtn
              variant="text"
              density="comfortable"
              readonly
              :color="item.color"
              :icon="item.icon"
            />
          </template>
        </VChip>
      </slot>
    </template>
    <template #default>
      <VSheet
        color="default"
        max-height="300"
      >
        <VInfiniteScroll
          @load="onLoad"
        >
          <template #default>
            <VList v-if="responseList !== null">
              <VListItem
                v-for="value in responseList"
                :active="items?.indexOf(value) > -1"
                :value="value"
                :title="value.name"
                :subtitle="value.description"
                :prepend-icon="value.icon"
                @click="addEntity(value)"
              >
                <template
                  #append
                  v-if="value.parent !== null"
                >
                  <div class="text-right">
                    <div class="text-body-medium">{{ value.parent.title }}</div>
                    <div class="text-body-small opacity-50">{{ value.parent.name }}</div>
                  </div>
                </template>
              </VListItem>
            </VList>
          </template>
        </VInfiniteScroll>
      </VSheet>
    </template>
  </VMenu>
</template>

<style scoped>

</style>