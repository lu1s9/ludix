<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { activityCatalog } from '@/activities/catalog'
import TypeIcon from '@/components/TypeIcon.vue'
import { registry } from '@/activities/registry'
import { createActivity } from '@/core/activity'
import { typeIcons } from '@/core/typeIcons'
import type { ActivityType, Locale } from '@/core/types'
import { activeStorage } from '@/session'

const { t, locale } = useI18n()
const router = useRouter()

/** The longer explanation of each reason stays folded until asked for. */
const whyOpen = ref(false)

async function create(type: ActivityType) {
  const definition = registry[type]
  if (!definition) return
  // A new activity is written in the language the app is being used in.
  const activity = createActivity(type, definition.createDefaultContent(), locale.value as Locale)
  await (await activeStorage()).save(activity)
  await router.push({ name: 'edit', params: { id: activity.id } })
}

const cardClass =
  'flex min-h-49 flex-col gap-3.5 rounded-card border border-line bg-white p-[22px] text-left text-ink'
</script>

<template>
  <section class="flex flex-wrap items-center gap-12 pt-4 pb-10 sm:pt-8">
    <div class="flex min-w-0 flex-[999_1_460px] flex-col gap-5">
      <p
        class="self-start rounded-full bg-sand px-3 py-1.5 text-[13px] font-semibold text-ink-muted"
      >
        {{ t('home.badge') }}
      </p>
      <h1
        class="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-6xl"
      >
        {{ t('home.title') }}
        <span class="block text-brand">{{ t('home.titleTada') }}</span>
      </h1>
      <p class="max-w-[560px] text-lg leading-relaxed text-ink-muted sm:text-[19px]">
        {{ t('home.subtitle') }}
      </p>
    </div>

    <!-- A drawing of a question being played. Decorative. -->
    <div class="hidden min-w-0 flex-[1_1_340px] justify-center sm:flex" aria-hidden="true">
      <div class="relative h-[300px] w-[340px]">
        <div
          class="absolute top-[18px] left-[30px] h-[250px] w-[290px] rotate-5 rounded-[22px] bg-[#ffe3db]"
        />
        <div
          class="demo-font absolute top-2 left-3.5 flex w-[300px] flex-col gap-2.5 rounded-[22px] border border-line bg-white p-5 shadow-[0_18px_40px_-20px_rgba(28,27,31,0.35)]"
        >
          <div class="flex gap-1">
            <span class="h-1.5 flex-1 rounded-full bg-[#0369a1]" />
            <span class="h-1.5 flex-1 rounded-full bg-[#0369a1]" />
            <span class="h-1.5 flex-1 rounded-full bg-slate-200" />
            <span class="h-1.5 flex-1 rounded-full bg-slate-200" />
          </div>
          <div class="text-lg font-bold text-slate-900">{{ t('home.demo.question') }}</div>
          <div
            v-for="option in ['a', 'b', 'c'] as const"
            :key="option"
            class="flex items-center gap-2.5 rounded-xl border-2 border-b-4 px-3 py-2.5 font-semibold"
            :class="
              option === 'b'
                ? 'border-[#15803d] bg-[#dcfce7] text-[#14532d]'
                : 'border-slate-300 text-slate-900'
            "
          >
            <span
              class="flex size-6 items-center justify-center rounded-[7px] text-[13px] uppercase"
              :class="option === 'b' ? 'bg-[#15803d] text-white' : 'bg-slate-100'"
            >
              <svg
                v-if="option === 'b'"
                class="size-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M5 12l5 5 9-10" />
              </svg>
              <template v-else>{{ option }}</template>
            </span>
            {{ t(`home.demo.${option}`) }}
          </div>
        </div>
        <div
          class="absolute -top-3.5 -right-1.5 rotate-6 rounded-full bg-ink px-3.5 py-2 font-display text-[15px] font-bold text-white"
        >
          {{ t('home.demo.correct') }}
        </div>
      </div>
    </div>
  </section>

  <section class="flex flex-col gap-5 pb-12" aria-labelledby="types-title">
    <h2 id="types-title" class="font-display text-[28px] font-bold tracking-tight">
      {{ t('home.typesTitle') }}
    </h2>
    <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
      <template v-for="item in activityCatalog" :key="item.type">
        <!-- The whole card creates the activity. -->
        <button
          v-if="registry[item.type]"
          type="button"
          :class="cardClass"
          class="cursor-pointer hover:border-ink"
          @click="create(item.type)"
        >
          <TypeIcon :type="item.type" :size="52" />
          <span class="flex flex-col gap-1.5">
            <span class="font-display text-xl font-bold">
              {{ t(`activityTypes.${item.type}.label`) }}
            </span>
            <span class="text-[15px] leading-snug text-ink-muted">
              {{ t(`activityTypes.${item.type}.description`) }}
            </span>
          </span>
          <span
            class="mt-auto text-[15px] font-semibold"
            :style="{ color: typeIcons[item.type].fg }"
          >
            {{ t('home.create') }} <span aria-hidden="true">→</span>
          </span>
        </button>
        <div v-else :class="cardClass">
          <TypeIcon :type="item.type" :size="52" />
          <span class="flex flex-col gap-1.5">
            <span class="font-display text-xl font-bold">
              {{ t(`activityTypes.${item.type}.label`) }}
            </span>
            <span class="text-[15px] leading-snug text-ink-muted">
              {{ t(`activityTypes.${item.type}.description`) }}
            </span>
          </span>
          <span
            class="mt-auto self-start rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn"
          >
            {{ t('home.comingSoon') }}
          </span>
        </div>
      </template>

      <div class="flex min-h-49 flex-col gap-3 rounded-card bg-ink p-[22px] text-paper">
        <h3 class="font-display text-xl font-bold">{{ t('home.firstTime.title') }}</h3>
        <ol class="flex flex-col gap-2.5 text-[15px] leading-snug">
          <li
            v-for="(step, index) in ['one', 'two', 'three'] as const"
            :key="step"
            class="flex gap-2.5"
          >
            <span
              class="flex size-[22px] flex-none items-center justify-center rounded-full bg-brand text-xs font-bold text-white"
              aria-hidden="true"
            >
              {{ index + 1 }}
            </span>
            {{ t(`home.firstTime.steps.${step}`) }}
          </li>
        </ol>
      </div>
    </div>
  </section>

  <section class="rounded-card border border-line bg-white p-[22px]">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <ul class="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium">
        <li
          v-for="point in ['free', 'noAccount', 'yours', 'open'] as const"
          :key="point"
          class="flex items-center gap-2"
        >
          <svg
            class="size-4 flex-none text-[#15803d]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12l5 5 9-10" />
          </svg>
          {{ t(`about.points.${point}.title`) }}
        </li>
      </ul>
      <button
        type="button"
        class="inline-flex min-h-11 cursor-pointer items-center rounded-btn text-[15px] font-semibold underline underline-offset-4"
        :aria-expanded="whyOpen"
        aria-controls="why-details"
        @click="whyOpen = !whyOpen"
      >
        {{ t('about.whyTitle') }}
        <span class="ml-1" aria-hidden="true">{{ whyOpen ? '↑' : '→' }}</span>
      </button>
    </div>
    <ul
      v-show="whyOpen"
      id="why-details"
      class="mt-4 max-w-2xl space-y-3 border-t border-line pt-4"
    >
      <li v-for="point in ['free', 'noAccount', 'yours', 'open'] as const" :key="point">
        <strong>{{ t(`about.points.${point}.title`) }}</strong>
        <span class="text-ink-muted"> {{ t(`about.points.${point}.text`) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
/* The drawing imitates the player, which uses the system's rounded font. */
.demo-font {
  font-family: ui-rounded, 'SF Pro Rounded', system-ui, sans-serif;
}
</style>
