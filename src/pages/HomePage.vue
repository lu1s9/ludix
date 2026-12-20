<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { activityCatalog } from '@/activities/catalog'
import { useCreateActivity } from '@/activities/createActivity'
import { registry } from '@/activities/registry'
import { primaryButtonClass, secondaryButtonClass } from '@/components/editorStyles'
import TypeIcon from '@/components/TypeIcon.vue'
import { ACTIVITY_LANDINGS } from '@/core/seo'
import { typeIcons } from '@/core/typeIcons'

const { t } = useI18n()
const create = useCreateActivity()

/** The longer explanation of each reason stays folded until asked for. */
const whyOpen = ref(false)

const cardClass =
  'flex min-h-49 flex-col gap-3.5 rounded-card border border-line bg-white p-[22px] text-left text-ink transition-colors'
</script>

<template>
  <!-- Hero sobre retícula modular limpia (sin rotaciones ni decoración genérica) -->
  <section
    class="ludix-grid mb-12 rounded-[22px] border border-line bg-paper px-5 py-8 sm:px-9 sm:py-11"
  >
    <div class="grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10">
      <div class="flex min-w-0 flex-col gap-5">
        <p
          class="inline-flex items-center gap-2 text-xs font-bold tracking-[0.07em] text-brand-ink uppercase"
        >
          <span class="size-2 flex-none rounded-[2px] bg-brand" aria-hidden="true" />
          {{ t('home.badge') }}
        </p>
        <h1
          class="font-display text-4xl leading-[1.04] font-extrabold tracking-[-0.03em] sm:text-[54px]"
        >
          {{ t('home.title') }}
        </h1>
        <p class="max-w-[540px] text-[17px] leading-relaxed text-ink-muted sm:text-lg">
          {{ t('home.subtitle') }}
        </p>
        <div class="flex flex-wrap items-center gap-3 pt-1">
          <a href="#types-title" :class="[primaryButtonClass, 'min-h-12 px-5 text-[15px]']">
            {{ t('home.chooseActivity') }}
            <span aria-hidden="true">↓</span>
          </a>
          <RouterLink
            :to="{ name: 'library' }"
            :class="[secondaryButtonClass, 'min-h-12 px-5 text-[15px]']"
          >
            {{ t('nav.myActivities') }}
          </RouterLink>
        </div>
      </div>

      <!-- Vista en vivo decorativa, geométrica y precisa -->
      <div
        class="rounded-card border border-line bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.06)]"
        aria-hidden="true"
      >
        <div
          class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3"
        >
          <span class="text-xs font-bold text-ink">{{ t('home.demo.barTitle') }}</span>
          <span class="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-ink">
            {{ t('home.demo.badge') }}
          </span>
        </div>

        <div class="demo-font flex flex-col gap-2.5">
          <div class="flex gap-1">
            <span class="h-1.5 flex-1 rounded-full bg-brand" />
            <span class="h-1.5 flex-1 rounded-full bg-brand" />
            <span class="h-1.5 flex-1 rounded-full bg-sand" />
            <span class="h-1.5 flex-1 rounded-full bg-sand" />
          </div>
          <div class="pt-0.5 text-[17px] font-bold text-ink">{{ t('home.demo.question') }}</div>
          <div
            v-for="option in ['a', 'b', 'c'] as const"
            :key="option"
            class="flex items-center justify-between gap-2.5 rounded-xl border-2 border-b-4 px-3 py-2.5 text-[15px] font-semibold"
            :class="
              option === 'b'
                ? 'border-[#15803d] bg-[#dcfce7] text-[#14532d]'
                : 'border-line-strong text-ink'
            "
          >
            <span class="flex items-center gap-2.5">
              <span
                class="flex size-6 items-center justify-center rounded-[7px] text-[13px] uppercase"
                :class="option === 'b' ? 'bg-[#15803d] text-white' : 'bg-sand text-ink-muted'"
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
            </span>
            <span v-if="option === 'b'" class="text-xs font-bold">
              {{ t('home.demo.correct') }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="flex flex-col gap-5 pb-12" aria-labelledby="types-title">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="types-title" class="font-display text-[28px] font-bold tracking-tight">
        {{ t('home.typesTitle') }}
      </h2>
      <p class="text-sm font-medium text-ink-muted">{{ t('home.typesMeta') }}</p>
    </div>

    <div class="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
      <template v-for="(item, index) in activityCatalog" :key="item.type">
        <!-- The whole card creates the activity. -->
        <button
          v-if="registry[item.type]"
          type="button"
          :class="cardClass"
          class="cursor-pointer hover:border-ink"
          @click="create(item.type)"
        >
          <span class="flex w-full items-start justify-between gap-3">
            <TypeIcon :type="item.type" :size="48" />
            <span
              class="rounded-md bg-sand px-2 py-0.5 font-mono text-xs font-semibold text-ink-muted"
              aria-hidden="true"
            >
              {{ String(index + 1).padStart(2, '0') }}
            </span>
          </span>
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
          <TypeIcon :type="item.type" :size="48" />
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

  <section
    class="mb-6 rounded-card border border-line bg-white px-5 py-4"
    aria-labelledby="guides-title"
  >
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <h2 id="guides-title" class="font-semibold text-ink">
        {{ t('home.guidesLabel') }}
      </h2>
      <ul class="flex flex-wrap gap-x-4 gap-y-1.5">
        <li v-for="entry in ACTIVITY_LANDINGS" :key="entry.slug">
          <RouterLink
            :to="{ name: 'activity-landing', params: { slug: entry.slug } }"
            class="text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            {{ t(`activityTypes.${entry.type}.label`) }}
          </RouterLink>
        </li>
      </ul>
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
            class="size-4 flex-none text-brand"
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
        class="inline-flex min-h-11 cursor-pointer items-center rounded-btn text-[15px] font-semibold text-brand-ink underline underline-offset-4"
        :aria-expanded="whyOpen"
        aria-controls="why-details"
        @click="whyOpen = !whyOpen"
      >
        {{ t('about.whyTitle') }}
        <span class="ml-1" aria-hidden="true">{{ whyOpen ? '↑' : '→' }}</span>
      </button>
    </div>
    <div
      v-show="whyOpen"
      id="why-details"
      class="mt-4 max-w-2xl space-y-4 border-t border-line pt-4"
    >
      <p class="text-[15px] leading-relaxed text-ink-muted">
        {{ t('about.origin') }}
      </p>
      <ul class="space-y-3">
        <li v-for="point in ['free', 'noAccount', 'yours', 'open'] as const" :key="point">
          <strong>{{ t(`about.points.${point}.title`) }}</strong>
          <span class="text-ink-muted"> {{ t(`about.points.${point}.text`) }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* The drawing imitates the player, which uses the system's rounded font. */
.demo-font {
  font-family: ui-rounded, 'SF Pro Rounded', system-ui, sans-serif;
}
</style>
