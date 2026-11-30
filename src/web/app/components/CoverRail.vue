<script setup lang="ts">
/** A horizontal row of covers with snap scrolling and arrow buttons; hovering a cover dims the rest. */
defineProps<{ title: string, count?: number, to?: string }>()

const scroller = useTemplateRef<HTMLElement>('scroller')
const { arrivedState } = useScroll(scroller)
const overflowing = ref(false)

function measure() {
  const el = scroller.value
  overflowing.value = !!el && el.scrollWidth > el.clientWidth + 4
}
useResizeObserver(scroller, measure)
onMounted(measure)

function page(dir: 1 | -1) {
  const el = scroller.value
  if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
}
</script>

<template>
  <section class="rail-section relative">
    <div class="mb-3 flex items-end justify-between gap-4 px-5 sm:px-8 lg:px-10">
      <h2 class="font-display text-xl text-white sm:text-2xl">
        {{ title }}
        <span
          v-if="count !== undefined"
          class="ml-1 align-middle font-sans text-sm font-medium text-ink-400 tabular"
        >{{ count }}</span>
      </h2>
      <div class="flex items-center gap-2">
        <slot name="actions" />
        <template v-if="overflowing">
          <UButton
            icon="i-lucide-chevron-left"
            color="neutral"
            variant="soft"
            size="sm"
            aria-label="Nazaj"
            :disabled="arrivedState.left"
            @click="page(-1)"
          />
          <UButton
            icon="i-lucide-chevron-right"
            color="neutral"
            variant="soft"
            size="sm"
            aria-label="Naprej"
            :disabled="arrivedState.right"
            @click="page(1)"
          />
        </template>
      </div>
    </div>
    <div
      ref="scroller"
      class="rail flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pt-2 pb-5 sm:scroll-px-8 sm:gap-5 sm:px-8 lg:scroll-px-10 lg:px-10"
      style="scrollbar-width: none"
    >
      <slot />
    </div>
  </section>
</template>

<style scoped>
.rail::-webkit-scrollbar { display: none; }
/* The row dims around the focused cover. */
.rail :deep(.tile) { transition: opacity 250ms var(--ease-out-expo), filter 250ms var(--ease-out-expo); }
.rail:has(.tile:hover, .tile:focus-visible) :deep(.tile:not(:hover, :focus-visible)) {
  opacity: 0.42;
  filter: saturate(0.55);
}
</style>
