<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ kind: 'privacy' | 'terms' }>()
const { t } = useI18n()

const sections = computed(() =>
  props.kind === 'privacy'
    ? (['noAccount', 'withAccount', 'shared', 'cookies', 'deletion'] as const)
    : (['free', 'ownership', 'acceptableUse', 'warranty'] as const),
)
</script>

<template>
  <article class="mx-auto max-w-2xl rounded-card border border-line bg-white p-6 sm:p-10">
    <h1 class="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
      {{ t(`legal.${kind}.title`) }}
    </h1>
    <p class="mt-3 text-base leading-relaxed text-ink-muted">
      {{ t(`legal.${kind}.intro`) }}
    </p>

    <div class="mt-8 space-y-6">
      <section v-for="key in sections" :key="key" class="space-y-2">
        <h2 class="font-display text-xl font-bold">
          {{ t(`legal.${kind}.sections.${key}.title`) }}
        </h2>
        <p class="text-[15px] leading-relaxed text-ink-muted">
          {{ t(`legal.${kind}.sections.${key}.body`) }}
        </p>
      </section>
    </div>

    <p class="mt-8 border-t border-line pt-5 text-sm text-ink-muted">
      {{ t('legal.updated') }}
    </p>
  </article>
</template>
