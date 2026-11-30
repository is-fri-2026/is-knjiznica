<script setup lang="ts">
/** Copies drawn as little spines: filled = on the shelf, hollow = out. */
const props = defineProps<{ available: number, total: number }>()
const shown = computed(() => Math.min(props.total, 8))
</script>

<template>
  <div
    class="flex items-end gap-1"
    :aria-label="`Na voljo ${available} od ${total}`"
    role="img"
  >
    <span
      v-for="i in shown"
      :key="i"
      class="h-4 w-2 rounded-[2px] border-2"
      :class="i <= available ? 'border-mint bg-mint' : 'border-ink-500 bg-transparent'"
    />
    <span
      v-if="total > shown"
      class="ml-1 text-xs text-ink-300"
    >+{{ total - shown }}</span>
    <span
      v-if="total === 0"
      class="text-xs text-ink-400"
    >brez izvodov</span>
  </div>
</template>
