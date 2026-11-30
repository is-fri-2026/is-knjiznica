<script setup lang="ts">
import type { BookSummaryDto } from '#shared/types/dto'

/**
 * A cover on the wall with its title underneath. Hover or keyboard focus lifts the
 * cover a little; nothing else moves, so a row of covers stays calm to scan.
 */
const props = defineProps<{
  book: BookSummaryDto
  to: string
  /** Big outlined numeral beside the cover (queue position). */
  numeral?: number | null
  /** Library name, shown when the wall mixes several libraries. */
  library?: string | null
}>()

const status = computed(() => obiStatus(props.book))
</script>

<template>
  <NuxtLink
    :to="to"
    class="tile group/tile flex shrink-0 snap-start flex-col rounded-xl outline-none"
    :aria-label="`${book.title}, ${book.authors}. ${status.headline}, ${status.detail}`"
  >
    <div
      class="relative"
      :class="numeral ? 'pl-[4.5rem] sm:pl-20' : ''"
    >
      <span
        v-if="numeral"
        class="numeral-outline pointer-events-none absolute bottom-0 left-0 text-[8.5rem] text-ink-600 sm:text-[10rem]"
        aria-hidden="true"
      >{{ numeral }}</span>
      <div class="lift w-[9.5rem] rounded-[5px_9px_9px_5px] sm:w-[10.5rem]">
        <BookCover :book="book">
          <ObiBand :status="status" />
        </BookCover>
      </div>
    </div>
    <div
      class="mt-2.5 w-[9.5rem] sm:w-[10.5rem]"
      :class="numeral ? 'ml-[4.5rem] sm:ml-20' : ''"
    >
      <p class="line-clamp-2 text-sm leading-snug font-bold text-white transition-colors duration-150 group-hover/tile:text-sakura-300">
        {{ book.title }}
      </p>
      <p class="mt-0.5 truncate text-xs text-ink-300">
        {{ book.authors }}
      </p>
      <p
        v-if="library"
        class="mt-0.5 truncate text-xs text-ink-400"
      >
        {{ library }}
      </p>
    </div>
  </NuxtLink>
</template>

<style scoped>
/* Lift on hover: transform + shadow only (no layout), strong ease-out, short. */
.lift {
  transition: translate 200ms var(--ease-out-expo), box-shadow 200ms var(--ease-out-expo);
}
.tile:hover .lift,
.tile:focus-visible .lift {
  translate: 0 -4px;
  box-shadow: 0 14px 28px -12px rgb(0 0 0 / 0.7);
}
.tile:focus-visible .lift {
  outline: 3px solid var(--color-sakura-400);
  outline-offset: 3px;
}
.tile:active .lift {
  translate: 0 -2px;
  transition-duration: 100ms;
}
@media (hover: none) {
  .tile:hover .lift { translate: none; box-shadow: none; }
}
</style>
