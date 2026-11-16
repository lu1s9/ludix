<script setup lang="ts">
// Player rules: props only. No vue-i18n, router, stores or global styles.
//
// Items can be moved two ways: dragging (pointer events, works with mouse and
// touch) or tapping an item and then tapping where it goes (works with the
// keyboard too).
import { computed, ref, watch } from 'vue'
import { resolveText } from '@/core/activity'
import { isGroupingItemPlayable } from '@/core/incomplete'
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
      .filter((item) => isGroupingItemPlayable(item, props.locale))
      .map((item) => ({
        id: item.id,
        groupId: group.id,
        text: resolveText(item.text, props.locale),
        image: item.image,
        /** The description of the image, or nothing: the image is then decorative. */
        imageAlt: resolveText(item.imageAlt ?? {}, props.locale),
      })),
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

/** A zone the selected item can go to: any but the one it is already in. */
const isTarget = (zone: string) =>
  !checked.value && selected.value !== undefined && (placed.value[selected.value] ?? POOL) !== zone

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
        :class="{ 'is-pool': zone.id === POOL, 'is-target': isTarget(zone.id) }"
        :data-zone="zone.id"
        @click="tapZone(zone.id)"
      >
        <button type="button" class="gp-zone-name" :disabled="!selected || checked">
          <span>{{ zone.id === POOL ? `${zone.name} · ${itemsIn(POOL).length}` : zone.name }}</span>
          <span v-if="isTarget(zone.id)" class="gp-place">{{ strings.placeHere }}</span>
        </button>
        <div class="gp-items">
          <button
            v-for="item in itemsIn(zone.id)"
            :key="item.id"
            type="button"
            class="ap-block gp-item"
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
            <img
              v-if="item.image"
              class="gp-image"
              :src="item.image"
              :alt="item.imageAlt"
              draggable="false"
            />
            <span v-if="item.text">{{ item.text }}</span>
            <svg v-if="checked" class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                :d="placed[item.id] === item.groupId ? 'M5 12l5 5 9-10' : 'M6 6l12 12M18 6L6 18'"
              />
            </svg>
          </button>
        </div>
      </div>

      <div class="ap-feedback" role="status">
        <div
          v-if="checked"
          class="ap-feedback-card"
          :class="{ 'is-correct': score === items.length }"
        >
          <span class="ap-feedback-icon" aria-hidden="true">
            <svg v-if="score === items.length" class="ap-icon" viewBox="0 0 24 24">
              <path d="M5 12l5 5 9-10" />
            </svg>
            <svg v-else class="gp-star" viewBox="0 0 24 24">
              <path
                d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
              />
            </svg>
          </span>
          <strong class="ap-feedback-title">{{ strings.score(score, items.length) }}</strong>
        </div>
      </div>
      <div class="ap-actions">
        <p v-if="!checked && !allPlaced" class="ap-hint">{{ strings.placeAll }}</p>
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
          <svg class="ap-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
          </svg>
          {{ strings.retry }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* A group: a dashed box that waits for its items. */
.gp-zone {
  margin-bottom: 0.75rem;
  padding: 14px;
  border: 3px dashed var(--player-border);
  border-radius: 18px;
}

/* The pool of items still to place: a soft fill, no dashes. */
.gp-zone.is-pool {
  border-style: solid;
  border-color: var(--player-soft);
  background: var(--player-soft);
}

.gp-zone.is-target {
  border-color: var(--player-accent);
  cursor: pointer;
}

.gp-zone-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  width: 100%;
  margin: 0 0 0.625rem;
  padding: 0;
  border: 0;
  color: inherit;
  background: none;
  font: inherit;
  font-size: 1.125rem;
  font-weight: 800;
  text-align: left;
  overflow-wrap: anywhere;
}

.is-pool > .gp-zone-name {
  color: var(--player-muted);
  font-size: 0.8125rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.gp-zone-name:enabled {
  cursor: pointer;
}

.gp-place {
  color: var(--player-accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: none;
}

.gp-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 56px;
}

.gp-item {
  display: inline-flex;
  gap: 6px;
  max-width: 100%;
  padding: 6px 16px;
  border-radius: 14px;
  font-size: 1.0625rem;
  font-weight: 800;
  cursor: grab;
  /* Let a finger drag the item instead of scrolling the page. */
  touch-action: none;
  user-select: none;
}

.gp-item.is-dragging {
  position: relative;
  z-index: 1;
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.2);
  cursor: grabbing;
}

.gp-item.is-correct,
.gp-item.is-wrong {
  cursor: default;
}

.gp-image {
  max-height: 3.5rem;
  border-radius: 8px;
}

.gp-star {
  width: 1.25rem;
  height: 1.25rem;
  fill: currentColor;
}
</style>
