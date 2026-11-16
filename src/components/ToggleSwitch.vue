<script setup lang="ts">
// An option that is on or off. The whole line is the button; the knob moves
// to the right when it is on, so the state never depends on colour.
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="model"
    class="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-btn py-1.5 text-left text-[15px]"
    @click="model = !model"
  >
    <span><slot /></span>
    <span
      class="flex h-[26px] w-11 flex-none items-center rounded-full p-[3px]"
      :class="model ? 'justify-end bg-ink' : 'justify-start bg-ink-faint'"
      aria-hidden="true"
    >
      <span class="size-5 rounded-full bg-white" />
    </span>
  </button>
</template>
