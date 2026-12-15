<script>
const TILE_SIZE = 256
const MIN_ZOOM = 2
const MAX_ZOOM = 19
const MAX_LAT = 85.05112878
const DEFAULT_CENTER = [20, 0]
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

function isValidCoord(lat, long) {
  const hasLat = lat !== null && lat !== undefined && lat !== '' && Number.isFinite(Number(lat))
  const hasLong = long !== null && long !== undefined && long !== '' && Number.isFinite(Number(long))
  return hasLat && hasLong
}

function lonToWorldX(lon, zoom) {
  return (lon + 180) / 360 * TILE_SIZE * Math.pow(2, zoom)
}

function latToWorldY(lat, zoom) {
  const clamped = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat))
  const sin = Math.sin(clamped * Math.PI / 180)
  return (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * TILE_SIZE * Math.pow(2, zoom)
}

function worldXToLon(x, zoom) {
  return x / (TILE_SIZE * Math.pow(2, zoom)) * 360 - 180
}

function worldYToLat(y, zoom) {
  const n = Math.PI - 2 * Math.PI * y / (TILE_SIZE * Math.pow(2, zoom))
  return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
}

export default {
  name: 'LocationMap',
  props: {
    lat: {
      type: Number,
      default: null
    },
    long: {
      type: Number,
      default: null
    },
    editable: {
      type: Boolean,
      default: false
    },
    height: {
      type: [Number, String],
      default: 200
    },
    zoom: {
      type: Number,
      default: 16
    }
  },
  emits: ['update:lat', 'update:long'],
  data() {
    const hasCoords = isValidCoord(this.lat, this.long)
    return {
      centerLat: hasCoords ? Number(this.lat) : DEFAULT_CENTER[0],
      centerLng: hasCoords ? Number(this.long) : DEFAULT_CENTER[1],
      zoomLevel: hasCoords ? this.zoom : (this.editable ? 3 : 2),
      lastCoordsValid: hasCoords,
      width: 0,
      heightPx: 0,
      dragOffset: {x: 0, y: 0},
      pointerStart: null,
      pointerActive: false,
      moved: false,
      markerDragging: false,
      moving: false,
      resizeObserver: null
    }
  },
  computed: {
    hasCoords() {
      return isValidCoord(this.lat, this.long)
    },
    mapHeight() {
      return typeof this.height === 'number' ? `${this.height}px` : this.height
    },
    centerWorld() {
      return {
        x: lonToWorldX(this.centerLng, this.zoomLevel),
        y: latToWorldY(this.centerLat, this.zoomLevel)
      }
    },
    markerPos() {
      if (!this.hasCoords || !this.width || !this.heightPx) {
        return null
      }
      return {
        left: this.width / 2 + lonToWorldX(Number(this.long), this.zoomLevel) - this.centerWorld.x,
        top: this.heightPx / 2 + latToWorldY(Number(this.lat), this.zoomLevel) - this.centerWorld.y
      }
    },
    tiles() {
      if (!this.width || !this.heightPx) {
        return []
      }
      const count = Math.pow(2, this.zoomLevel)
      const maxTile = count - 1
      const startX = Math.floor((this.centerWorld.x - this.width / 2) / TILE_SIZE)
      const endX = Math.floor((this.centerWorld.x + this.width / 2) / TILE_SIZE)
      const startY = Math.max(0, Math.floor((this.centerWorld.y - this.heightPx / 2) / TILE_SIZE))
      const endY = Math.min(maxTile, Math.floor((this.centerWorld.y + this.heightPx / 2) / TILE_SIZE))
      const result = []
      for (let x = startX; x <= endX; x++) {
        const tileX = ((x % count) + count) % count
        for (let y = startY; y <= endY; y++) {
          result.push({
            key: `${this.zoomLevel}/${tileX}/${y}`,
            src: TILE_URL
              .replace('{z}', this.zoomLevel)
              .replace('{x}', tileX)
              .replace('{y}', y),
            left: x * TILE_SIZE - this.centerWorld.x + this.width / 2,
            top: y * TILE_SIZE - this.centerWorld.y + this.heightPx / 2
          })
        }
      }
      return result
    },
    layerStyle() {
      return {
        transform: `translate(${this.dragOffset.x}px, ${this.dragOffset.y}px)`
      }
    }
  },
  watch: {
    lat() {
      this.syncCenterFromProps()
    },
    long() {
      this.syncCenterFromProps()
    }
  },
  mounted() {
    this.updateSize()
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateSize())
      this.resizeObserver.observe(this.$refs.mapEl)
    }
  },
  beforeUnmount() {
    this.resizeObserver?.disconnect()
  },
  methods: {
    updateSize() {
      const el = this.$refs.mapEl
      if (!el) {
        return
      }
      this.width = el.clientWidth
      this.heightPx = el.clientHeight
    },
    syncCenterFromProps() {
      if (!this.hasCoords) {
        this.lastCoordsValid = false
        return
      }
      const wasValid = this.lastCoordsValid
      this.lastCoordsValid = true
      if (this.moving) {
        return
      }
      this.centerLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, Number(this.lat)))
      this.centerLng = Number(this.long)
      if (!wasValid) {
        this.zoomLevel = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom))
      }
    },
    setZoom(delta) {
      this.zoomLevel = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoomLevel + delta))
    },
    emitPoint(lat, long) {
      this.$emit('update:lat', Number(lat.toFixed(6)))
      this.$emit('update:long', Number(long.toFixed(6)))
    },
    eventToCoords(e) {
      const rect = this.$refs.mapEl.getBoundingClientRect()
      const worldX = this.centerWorld.x + (e.clientX - rect.left - this.width / 2)
      const worldY = this.centerWorld.y + (e.clientY - rect.top - this.heightPx / 2)
      return {
        lat: worldYToLat(worldY, this.zoomLevel),
        long: worldXToLon(worldX, this.zoomLevel)
      }
    },
    onMapPointerDown(e) {
      if (!this.editable || e.button !== 0) {
        return
      }
      this.pointerActive = true
      this.pointerStart = {x: e.clientX, y: e.clientY}
      this.moved = false
      this.dragOffset = {x: 0, y: 0}
      try {
        this.$refs.mapEl.setPointerCapture(e.pointerId)
      } catch (err) {
        // pointer capture can be unavailable in some browsers
      }
    },
    onMapPointerMove(e) {
      if (!this.editable || !this.pointerActive) {
        return
      }
      const dx = e.clientX - this.pointerStart.x
      const dy = e.clientY - this.pointerStart.y
      if (!this.moved && Math.hypot(dx, dy) > 4) {
        this.moved = true
      }
      if (this.moved) {
        this.dragOffset = {x: dx, y: dy}
      }
    },
    onMapPointerUp(e) {
      if (!this.editable || !this.pointerActive) {
        return
      }
      this.pointerActive = false
      try {
        this.$refs.mapEl.releasePointerCapture(e.pointerId)
      } catch (err) {
        // ignore
      }
      if (this.moved) {
        const worldX = this.centerWorld.x - this.dragOffset.x
        const worldY = this.centerWorld.y - this.dragOffset.y
        this.centerLng = Math.max(-180, Math.min(180, worldXToLon(worldX, this.zoomLevel)))
        this.centerLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, worldYToLat(worldY, this.zoomLevel)))
        this.dragOffset = {x: 0, y: 0}
        this.moved = false
        return
      }
      this.dragOffset = {x: 0, y: 0}
      const point = this.eventToCoords(e)
      this.moving = true
      this.emitPoint(point.lat, point.long)
      this.$nextTick(() => {
        this.moving = false
      })
    },
    onMarkerPointerDown(e) {
      if (!this.editable || e.button !== 0) {
        return
      }
      this.markerDragging = true
      this.moving = true
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch (err) {
        // ignore
      }
    },
    onMarkerPointerMove(e) {
      if (!this.markerDragging) {
        return
      }
      const point = this.eventToCoords(e)
      this.emitPoint(point.lat, point.long)
    },
    onMarkerPointerUp(e) {
      if (!this.markerDragging) {
        return
      }
      this.markerDragging = false
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch (err) {
        // ignore
      }
      this.moving = false
    }
  }
}
</script>

<template>
  <div
    ref="mapEl"
    class="location-map"
    :class="{
      'location-map--editable': editable,
      'location-map--dragging': pointerActive && moved
    }"
    :style="{height: mapHeight}"
    @pointerdown="onMapPointerDown"
    @pointermove="onMapPointerMove"
    @pointerup="onMapPointerUp"
    @pointercancel="onMapPointerUp"
    @dragstart.prevent
  >
    <div
      class="map-layer"
      :style="layerStyle"
    >
      <img
        v-for="tile in tiles"
        :key="tile.key"
        :src="tile.src"
        class="map-tile"
        :style="{left: tile.left + 'px', top: tile.top + 'px'}"
        alt=""
        draggable="false"
        @error="$event.target.classList.add('tile-error')"
      >
      <div
        v-if="markerPos"
        class="map-marker"
        :class="{'map-marker--editable': editable}"
        :style="{left: markerPos.left + 'px', top: markerPos.top + 'px'}"
        @pointerdown.stop.prevent="onMarkerPointerDown"
        @pointermove.stop="onMarkerPointerMove"
        @pointerup.stop="onMarkerPointerUp"
        @pointercancel.stop="onMarkerPointerUp"
      >
        <VIcon
          icon="mdi-map-marker"
          size="40"
          color="error"
        />
      </div>
    </div>
    <div
      v-if="editable"
      class="map-controls"
      @pointerdown.stop
    >
      <VBtn
        icon="mdi-plus"
        size="small"
        density="compact"
        variant="tonal"
        :title="$t('Zoom in')"
        @click.stop="setZoom(1)"
      />
      <VBtn
        icon="mdi-minus"
        size="small"
        density="compact"
        variant="tonal"
        :title="$t('Zoom out')"
        @click.stop="setZoom(-1)"
      />
    </div>
    <a
      class="map-attribution"
      href="https://www.openstreetmap.org/copyright"
      target="_blank"
      rel="noopener"
      @pointerdown.stop
    >© OpenStreetMap</a>
  </div>
</template>

<style scoped>
.location-map {
  position: relative;
  width: 100%;
  min-height: 100px;
  overflow: hidden;
  background: #dfe6ea;
  user-select: none;
}

.location-map--editable {
  cursor: grab;
  touch-action: none;
}

.location-map--dragging {
  cursor: grabbing;
}

.map-layer {
  position: absolute;
  inset: 0;
  will-change: transform;
}

.map-tile {
  position: absolute;
  width: 256px;
  height: 256px;
  pointer-events: none;
  user-select: none;
}

.map-tile.tile-error {
  visibility: hidden;
}

.map-marker {
  position: absolute;
  z-index: 1;
  display: flex;
  line-height: 1;
  transform: translate(-50%, -100%);
  pointer-events: none;
  filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.35));
}

.map-marker--editable {
  cursor: grab;
  pointer-events: auto;
}

.map-controls {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.map-attribution {
  position: absolute;
  right: 4px;
  bottom: 2px;
  z-index: 1;
  padding: 0 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.75);
  color: #333;
  font-size: 10px;
  text-decoration: none;
}
</style>
