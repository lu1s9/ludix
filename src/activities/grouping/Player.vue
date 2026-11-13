<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
//
// Items can be moved two ways: dragging (pointer events, works with mouse and
// touch) or tapping an item and then tapping where it goes (works with the
// keyboard too).
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { shuffled } from '@/core/shuffle'
import type { Activity, Locale } from '@/core/types'
import type { PlayerStrings } from '@/player/strings'

/** Pointer travel, in pixels, before a press counts as a drag instead of a tap. */
const DRAG_THRESHOLD = 6
/** Zone id of the pool of items not yet placed. */
const POOL = ''

const props = defineProps<{
  activity: Activity<'grouping'>
  locale: Locale
  strings: PlayerStrings
}>()

const groups = computed(() =>
  props.activity.content.groups.map((group) => ({
    id: group.id,
    name: resolveText(group.name, props.locale),
  })),
)

/** Every item that has something to show, with the group it belongs to. */
const items = computed(() =>
  props.activity.content.groups.flatMap((group) =>
    group.items
      .map((item) => ({
        id: item.id,
        groupId: group.id,
        text: resolveText(item.text, props.locale),
        image: item.image,
      }))
      .filter((item) => item.text || item.image),
  ),
)

const order = ref<string[]>([])
/** Item id → id of the zone it is in. Items missing here are in the pool. */
const placed = ref<Record<string, string>>({})
const selected = ref<string>()
const checked = ref(false)
const drag = ref<{ id: string; startX: number; startY: number; dx: number; dy: number }>()
let suppressClick = false

function restart() {
  order.value = shuffled(items.value.map((item) => item.id))
  placed.value = {}
  selected.value = undefined
  checked.value = false
  drag.value = undefined
}

// Restart when groups or items are added or removed, not on every keystroke.
watch(
  () => JSON.stringify([groups.value.map((group) => group.id), items.value.map((item) => item.id)]),
  restart,
  { immediate: true },
)

const itemsIn = (zone: string) =>
  order.value
    .map((id) => items.value.find((item) => item.id === id))
    .filter((item) => item !== undefined)
    .filter((item) => (placed.value[item.id] ?? POOL) === zone)

const allPlaced = computed(() => items.value.every((item) => placed.value[item.id]))
const score = computed(
  () => items.value.filter((item) => placed.value[item.id] === item.groupId).length,
)

function moveTo(itemId: string, zone: string) {
  const next = { ...placed.value }
  if (zone === POOL) delete next[itemId]
  else next[itemId] = zone
  placed.value = next
  selected.value = undefined
}

function tapItem(itemId: string) {
  if (suppressClick) {
    suppressClick = false
    return
  }
  if (checked.value) return
  selected.value = selected.value === itemId ? undefined : itemId
}

function tapZone(zone: string) {
  if (!checked.value && selected.value) moveTo(selected.value, zone)
}

function onPointerDown(event: PointerEvent, itemId: string) {
  if (checked.value || event.button !== 0) return
  suppressClick = false
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  drag.value = { id: itemId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 }
}

function onPointerMove(event: PointerEvent) {
  if (!drag.value) return
  drag.value.dx = event.clientX - drag.value.startX
  drag.value.dy = event.clientY - drag.value.startY
}

function onPointerUp(event: PointerEvent) {
  const current = drag.value
  drag.value = undefined
  if (!current || Math.hypot(current.dx, current.dy) < DRAG_THRESHOLD) return

  // It was a drag: the click that follows must not also toggle the selection.
  suppressClick = true
  const dragged = event.currentTarget as HTMLElement
  const zone = document
    .elementsFromPoint(event.clientX, event.clientY)
    .filter((element) => !dragged.contains(element))
    .map((element) => element.closest<HTMLElement>('[data-zone]'))
    .find((element) => element)
  if (zone) moveTo(current.id, zone.dataset.zone ?? POOL)
}

const isDragging = (itemId: string) =>
  drag.value?.id === itemId && Math.hypot(drag.value.dx, drag.value.dy) >= DRAG_THRESHOLD

function dragStyle(itemId: string) {
  return isDragging(itemId)
    ? { transform: `translate(${drag.value?.dx}px, ${drag.value?.dy}px)` }
    : undefined
}
</script>

<template>
  <div class="gp">
    <p v-if="items.length === 0 || groups.length === 0" class="ap-hint">{{ strings.empty }}</p>

    <template v-else>
      <p class="ap-hint">{{ strings.groupingHint }}</p>

      <div
        v-for="zone in [{ id: POOL, name: strings.pool }, ...groups]"
        :key="zone.id"
        class="gp-zone"
        :class="{ 'is-pool': zone.id === POOL, 'is-target': selected && !checked }"
        :data-zone="zone.id"
        @click="tapZone(zone.id)"
      >
        <button type="button" class="gp-zone-name" :disabled="!selected || checked">
          {{ zone.name }}
        </button>
        <div class="gp-items">
          <button
            v-for="item in itemsIn(zone.id)"
            :key="item.id"
            type="button"
            class="gp-item"
            :class="{
              'is-selected': selected === item.id,
              'is-dragging': isDragging(item.id),
              'is-correct': checked && placed[item.id] === item.groupId,
              'is-wrong': checked && placed[item.id] !== item.groupId,
            }"
            :style="dragStyle(item.id)"
            :aria-pressed="selected === item.id"
            @click.stop="tapItem(item.id)"
            @pointerdown="onPointerDown($event, item.id)"
            @pointermove="onPointerMove"
            @pointerup="onPointerUp"
            @pointercancel="drag = undefined"
          >
            <img v-if="item.image" class="gp-image" :src="item.image" alt="" draggable="false" />
            <span v-if="item.text">{{ item.text }}</span>
            <span v-if="checked" aria-hidden="true">
              {{ placed[item.id] === item.groupId ? '✓' : '✗' }}
            </span>
          </button>
        </div>
      </div>

      <p class="ap-feedback is-correct" role="status">
        <template v-if="checked">{{ strings.score(score, items.length) }}</template>
      </p>
      <div class="ap-actions">
        <button
          v-if="!checked"
          type="button"
          class="ap-button"
          :disabled="!allPlaced"
          @click="checked = true"
        >
          {{ strings.check }}
        </button>
        <button v-else type="button" class="ap-button" @click="restart">
          {{ strings.retry }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.gp-zone {
  margin-bottom: 0.75rem;
  padding: 0.75rem;
  border: 2px dashed var(--player-border);
  border-radius: 0.5rem;
}

.gp-zone.is-pool {
  border-style: solid;
}

.gp-zone.is-target {
  border-color: var(--player-accent);
  cursor: pointer;
}

.gp-zone-name {
  display: block;
  margin: 0 0 0.5rem;
  padding: 0;
  border: 0;
  color: inherit;
  background: none;
  font: inherit;
  font-weight: 700;
  text-align: left;
  overflow-wrap: anywhere;
}

.gp-zone-name:enabled {
  cursor: pointer;
}

.gp-zone-name:disabled {
  color: inherit;
}

.gp-zone-name:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}

.gp-items {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  min-height: 2.75rem;
}

.gp-item {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.75rem;
  border: 2px solid var(--player-border);
  border-radius: 0.5rem;
  color: inherit;
  background: var(--player-surface);
  font: inherit;
  font-weight: 600;
  overflow-wrap: anywhere;
  cursor: grab;
  /* Let a finger drag the item instead of scrolling the page. */
  touch-action: none;
  user-select: none;
}

.gp-item:focus-visible {
  outline: 2px solid var(--player-accent);
  outline-offset: 2px;
}

.gp-item.is-selected {
  border-color: var(--player-accent);
}

.gp-item.is-dragging {
  position: relative;
  z-index: 1;
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.2);
  cursor: grabbing;
}

.gp-item.is-correct {
  border-color: var(--player-correct);
  background: var(--player-correct-bg);
  cursor: default;
}

.gp-item.is-wrong {
  border-color: var(--player-wrong);
  background: var(--player-wrong-bg);
  cursor: default;
}

.gp-image {
  max-height: 3.5rem;
  border-radius: 0.25rem;
}
</style>
