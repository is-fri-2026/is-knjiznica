<script setup lang="ts">
/** How much of a loan is used up, like a watch-progress bar: mint, then sun near the end, ember when overdue. */
const props = defineProps<{ checkedOutAt: string, dueAt: string, returned?: boolean }>()

// One "now" for the server render and hydration, so both draw the same bar.
const now = useState('due-bar-now', () => Date.now())
const days = computed(() => daysUntil(props.dueAt, now.value))
const progress = computed(() => {
  const start = new Date(props.checkedOutAt).getTime()
  const end = new Date(props.dueAt).getTime()
  return Math.min(1, Math.max(0.03, (now.value - start) / Math.max(1, end - start)))
})
const tone = computed(() => (days.value < 0 ? 'bg-ember' : days.value <= 3 ? 'bg-sun' : 'bg-mint'))
const label = computed(() => {
  if (days.value < 0) return `zamuda ${-days.value} ${plural(-days.value, ['dan', 'dneva', 'dni', 'dni'])}`
  return `vrni ${relativeDays(props.dueAt)}`
})
</script>

<template>
  <div>
    <div
      class="h-1.5 overflow-hidden rounded-full bg-ink-800"
      role="progressbar"
      :aria-valuenow="Math.round(progress * 100)"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="label"
    >
      <div
        class="h-full origin-left rounded-full transition-transform duration-500 ease-[var(--ease-out-expo)]"
        :class="tone"
        :style="{ transform: `scaleX(${progress})` }"
      />
    </div>
    <p class="mt-1.5 flex justify-between gap-2 text-xs">
      <span
        class="font-bold"
        :class="days < 0 ? 'text-ember' : days <= 3 ? 'text-sun' : 'text-ink-200'"
      >{{ label }}</span>
      <span class="tabular font-mono text-ink-400">{{ formatShort(dueAt) }}</span>
    </p>
  </div>
</template>
