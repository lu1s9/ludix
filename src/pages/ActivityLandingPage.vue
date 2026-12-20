<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useCreateActivity } from '@/activities/createActivity'
import { primaryButtonClass, secondaryButtonClass } from '@/components/editorStyles'
import TypeIcon from '@/components/TypeIcon.vue'
import { ACTIVITY_LANDINGS, applyPageSeo, findActivityLandingBySlug } from '@/core/seo'
import type { Locale } from '@/core/types'

const props = defineProps<{ slug: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const create = useCreateActivity()

const landing = computed(() => findActivityLandingBySlug(props.slug))
const currentLocale = computed<Locale>(() => (locale.value === 'en' ? 'en' : 'es'))
const copy = computed(() => landing.value?.copy[currentLocale.value])
const others = computed(() => ACTIVITY_LANDINGS.filter((item) => item.slug !== props.slug))

watchEffect(() => {
  if (!landing.value || !copy.value) {
    void router.replace({ name: 'home' })
    return
  }
  applyPageSeo({
    title: copy.value.title,
    description: copy.value.description,
    path: `/crear/${landing.value.slug}`,
    faq: copy.value.faq,
  })
})
</script>

<template>
  <article v-if="landing && copy" class="space-y-10">
    <!-- Breadcrumb -->
    <nav class="text-sm text-ink-muted" :aria-label="t('landing.breadcrumb')">
      <ol class="flex flex-wrap items-center gap-2">
        <li>
          <RouterLink :to="{ name: 'home' }" class="underline underline-offset-4 hover:text-ink">
            {{ t('app.name') }}
          </RouterLink>
        </li>
        <li aria-hidden="true">/</li>
        <li class="font-medium text-ink" aria-current="page">
          {{ t(`activityTypes.${landing.type}.label`) }}
        </li>
      </ol>
    </nav>

    <!-- Hero -->
    <section
      class="ludix-grid rounded-[22px] border border-line bg-paper px-5 py-8 sm:px-9 sm:py-11"
    >
      <div class="max-w-3xl space-y-5">
        <div class="flex flex-wrap items-center gap-3">
          <TypeIcon :type="landing.type" :size="48" />
          <span
            class="inline-flex items-center gap-2 text-xs font-bold tracking-[0.07em] text-brand-ink uppercase"
          >
            <span class="size-2 flex-none rounded-[2px] bg-brand" aria-hidden="true" />
            {{ t('home.badge') }}
          </span>
        </div>

        <h1
          class="font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.03em] sm:text-5xl"
        >
          {{ copy.h1 }}
        </h1>

        <p class="max-w-2xl text-[17px] leading-relaxed text-ink-muted sm:text-lg">
          {{ copy.lead }}
        </p>

        <div class="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            :class="[primaryButtonClass, 'min-h-12 px-5 text-[15px]']"
            @click="create(landing.type)"
          >
            {{ t('landing.createNow') }}
            <span aria-hidden="true">→</span>
          </button>
          <RouterLink
            :to="{ name: 'home' }"
            :class="[secondaryButtonClass, 'min-h-12 px-5 text-[15px]']"
          >
            {{ t('landing.allFormats') }}
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Qué incluye -->
    <section class="space-y-4" aria-labelledby="highlights-title">
      <h2 id="highlights-title" class="font-display text-2xl font-bold tracking-tight">
        {{ t('landing.whatIncludes') }}
      </h2>
      <ul class="grid gap-4 sm:grid-cols-3">
        <li
          v-for="(item, index) in copy.highlights"
          :key="index"
          class="flex flex-col gap-3 rounded-card border border-line bg-white p-5"
        >
          <span
            class="inline-flex size-7 items-center justify-center rounded-md bg-brand-soft font-mono text-xs font-bold text-brand-ink"
            aria-hidden="true"
          >
            0{{ index + 1 }}
          </span>
          <p class="text-[15px] leading-relaxed text-ink">{{ item }}</p>
        </li>
      </ul>
    </section>

    <!-- Preguntas frecuentes -->
    <section class="space-y-4" aria-labelledby="faq-title">
      <h2 id="faq-title" class="font-display text-2xl font-bold tracking-tight">
        {{ t('landing.faqTitle') }}
      </h2>
      <div class="divide-y divide-line overflow-hidden rounded-card border border-line bg-white">
        <details v-for="entry in copy.faq" :key="entry.question" class="group p-5" open>
          <summary class="cursor-pointer list-none font-display text-[17px] font-bold text-ink">
            {{ entry.question }}
          </summary>
          <p class="mt-2.5 text-[15px] leading-relaxed text-ink-muted">
            {{ entry.answer }}
          </p>
        </details>
      </div>
    </section>

    <!-- Otros formatos (enlazado interno) -->
    <section class="space-y-4" aria-labelledby="others-title">
      <h2 id="others-title" class="font-display text-2xl font-bold tracking-tight">
        {{ t('landing.otherFormats') }}
      </h2>
      <ul class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
        <li v-for="other in others" :key="other.slug">
          <RouterLink
            :to="{ name: 'activity-landing', params: { slug: other.slug } }"
            class="flex items-center gap-3 rounded-row border border-line bg-white p-3.5 text-ink hover:border-ink"
          >
            <TypeIcon :type="other.type" :size="36" />
            <span class="min-w-0 flex-1">
              <span class="block font-display text-base font-bold">
                {{ t(`activityTypes.${other.type}.label`) }}
              </span>
              <span class="block truncate text-xs text-ink-muted">
                {{ t('landing.viewFormat') }}
              </span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </article>
</template>
