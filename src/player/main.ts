// Entry point of the standalone player that goes inside exported HTML files.
// Built once per activity type by `scripts/build-players.mjs`, which points
// `virtual:activity-player` at that type's Player.vue.
import { createApp } from 'vue'
import Player from 'virtual:activity-player'
import { preferredLocale } from '@/core/activity'
import { ACTIVITY_DATA_ID } from '@/core/export'
import type { Activity } from '@/core/types'
import PlayerShell from './PlayerShell.vue'

const data = document.getElementById(ACTIVITY_DATA_ID)
if (data?.textContent) {
  const activity: Activity = JSON.parse(data.textContent)
  createApp(PlayerShell, {
    activity,
    // Starts in the reader's language when the activity is written in it.
    locale: preferredLocale(activity, navigator.language),
    player: Player,
  }).mount('#app')
}
