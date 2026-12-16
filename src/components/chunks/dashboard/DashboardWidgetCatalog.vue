<script>
const CATEGORY_TITLES = {
  system: 'System',
  storage: 'Storage',
  activity: 'Activity',
  cameras: 'Cameras',
  sensors: 'Sensors',
  plugins: 'Plugins',
  general: 'Other'
}

export default {
  name: 'DashboardWidgetCatalog',
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    catalog: {
      type: Array,
      default: () => []
    }
  },
  emits: ['update:modelValue', 'select'],
  data() {
    return {
      search: ''
    }
  },
  computed: {
    filtered() {
      const term = this.search.trim().toLowerCase()
      if (!term) {
        return this.catalog
      }
      return this.catalog.filter(item => {
        return `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(term)
      })
    },
    groups() {
      const map = {}
      for (const item of this.filtered) {
        if (!map[item.category]) {
          map[item.category] = []
        }
        map[item.category].push(item)
      }
      return Object.entries(map).map(([key, items]) => ({
        key,
        title: this.$t(CATEGORY_TITLES[key] || key),
        items
      }))
    }
  },
  watch: {
    modelValue(value) {
      if (value) {
        this.search = ''
      }
    }
  },
  methods: {
    close() {
      this.$emit('update:modelValue', false)
    },
    choose(descriptor) {
      this.$emit('select', descriptor)
      this.close()
    }
  }
}
</script>

<template>
  <VDialog
    :model-value="modelValue"
    max-width="820"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <VCard class="d-flex flex-column" style="max-height: 82vh">
      <VCardItem :title="$t('Add widget')">
        <template #append>
          <VBtn
            icon="mdi-close"
            variant="text"
            size="small"
            density="comfortable"
            @click="close"
          />
        </template>
      </VCardItem>
      <VCardText class="pb-2">
        <VTextField
          v-model="search"
          :placeholder="$t('Search')"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          hide-details
          clearable
        />
      </VCardText>
      <VDivider/>
      <VCardText class="overflow-auto pa-4">
        <div v-if="!groups.length" class="text-center py-8 opacity-60">
          {{ $t('No data') }}
        </div>
        <div
          v-for="group in groups"
          :key="group.key"
          class="mb-4"
        >
          <div class="text-caption text-uppercase font-weight-medium opacity-55 mb-2">
            {{ group.title }}
          </div>
          <div class="catalog-grid">
            <VCard
              v-for="item in group.items"
              :key="item.type"
              variant="tonal"
              class="catalog-item"
              hover
              @click="choose(item)"
            >
              <div class="d-flex align-start ga-3 pa-3">
                <VIcon :icon="item.icon || 'mdi-widgets-outline'" size="22" color="primary"/>
                <div class="min-w-0">
                  <div class="text-body-2 font-weight-medium">{{ item.title }}</div>
                  <div class="text-caption opacity-65 catalog-item__desc">{{ item.description }}</div>
                </div>
              </div>
            </VCard>
          </div>
        </div>
      </VCardText>
    </VCard>
  </VDialog>
</template>

<style scoped>
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
}

.catalog-item {
  cursor: pointer;
  border-radius: 10px;
}

.catalog-item__desc {
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
