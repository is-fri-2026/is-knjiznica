<script setup lang="ts">
import type { BookSummaryDto } from '#shared/types/dto'

/**
 * A cover on the wall. On hover or keyboard focus it opens sideways into a title card
 * (neighbours slide aside, the rest of the row dims) and reports its colour so the
 * wall's ambient light can follow it.
 */
const props = defineProps<{
  book: BookSummaryDto
  to: string
  /** Big outlined numeral behind the cover (queue position, ranking). */
  numeral?: number | null
}>()
const emit = defineEmits<{ focusCover: [glow: string] }>()

const status = computed(() => obiStatus(props.book))
const glow = computed(() => coverStyle(props.book).glow)
const meta = computed(() => [props.book.genre, props.book.publishedYear, props.book.language?.toUpperCase()].filter(Boolean).join(' · '))
</script>

<template>
  <NuxtLink
    :to="to"
    class="tile group/tile relative flex shrink-0 snap-start rounded-xl outline-none"
    :class="numeral ? 'pl-[4.5rem] sm:pl-20' : ''"
    :aria-label="`${book.title}, ${book.authors}. ${status.headline}, ${status.detail}`"
    @mouseenter="emit('focusCover', glow)"
    @focus="emit('focusCover', glow)"
  >
    <span
      v-if="numeral"
      class="numeral-outline pointer-events-none absolute bottom-0 left-0 text-[8.5rem] text-ink-500 transition-colors group-hover/tile:text-ink-300 sm:text-[10rem]"
      aria-hidden="true"
    >{{ numeral }}</span>

    <div class="cover-wrap relative w-[9.5rem] shrink-0 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover/tile:-translate-y-1 group-focus-visible/tile:-translate-y-1 sm:w-[10.5rem]">
      <div
        class="rounded-[5px_9px_9px_5px] transition-shadow duration-300 group-hover/tile:shadow-[0_18px_40px_-12px_var(--tile-glow)] group-focus-visible/tile:shadow-[0_18px_40px_-12px_var(--tile-glow)] group-focus-visible/tile:ring-3 group-focus-visible/tile:ring-sakura-400 group-focus-visible/tile:ring-offset-2 group-focus-visible/tile:ring-offset-ink-950"
        :style="{ '--tile-glow': glow }"
      >
        <BookCover :book="book">
          <ObiBand :status="status" />
        </BookCover>
      </div>
    </div>

    <!-- The title card that slides open next to the cover -->
    <div class="card grid w-0 overflow-hidden opacity-0 transition-[width,opacity] duration-300 ease-[var(--ease-out-expo)] group-hover/tile:w-60 group-hover/tile:opacity-100 group-focus-visible/tile:w-60 group-focus-visible/tile:opacity-100 max-sm:hidden">
      <div class="flex w-60 flex-col py-1 pr-2 pl-4">
        <p class="font-display line-clamp-3 text-xl leading-tight text-white">
          {{ book.title }}
        </p>
        <p class="mt-1.5 line-clamp-2 text-sm text-ink-200">
          {{ book.authors }}
        </p>
        <p
          v-if="meta"
          class="mt-1 text-xs text-ink-400"
        >
          {{ meta }}
        </p>
        <div class="mt-auto space-y-2.5">
          <CopyPips
            :available="book.availableCopies"
            :total="book.totalCopies"
          />
          <p
            class="text-sm font-bold"
            :class="{ 'text-sun': status.tone === 'held', 'text-mint': status.tone === 'available', 'text-sky': status.tone === 'queued', 'text-ember': status.tone === 'overdue', 'text-ink-100': ['mine', 'out', 'none'].includes(status.tone) }"
          >
            {{ status.headline }} · <span class="font-medium">{{ status.detail }}</span>
          </p>
          <span class="inline-flex items-center gap-1.5 text-sm font-bold text-sakura-400">
            Odpri knjigo <UIcon
              name="i-lucide-arrow-right"
              class="size-4"
            />
          </span>
        </div>
      </div>
    </div>
  </NuxtLink>
</template>
