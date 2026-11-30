<script setup lang="ts">
/**
 * A generated bunko cover: cel colour, ink outline, a genre motif drawn in line,
 * screentone shading and the title set in display type. Scales with its container.
 */
const props = defineProps<{
  book: { id: number, title: string, authors: string, genre?: string | null, coverUrl?: string | null }
  /** Hide the title (when it is printed next to the cover anyway). */
  bare?: boolean
}>()

const style = computed(() => coverStyle(props.book))
/** Three compositions per motif: centred, close-up and tilted, offset small. */
const motifTransform = ['', 'translate(-18 -10) scale(1.45)', 'rotate(-14 50 50) translate(16 10) scale(.78)']
/** Scenes (moon over a city, a knight on a board, a column) only read whole: never crop them. */
const objectMotifs = new Set(['circuit', 'terminal', 'graph', 'database', 'geometry', 'stars', 'feather'])
const transform = computed(() => (objectMotifs.has(style.value.motif) ? motifTransform[style.value.variant] : ''))
const firstAuthor = computed(() => props.book.authors.split(',')[0]?.trim() ?? '')
/** Title size from the longest word, so no word ever breaks mid-way. */
const titleSize = computed(() => {
  const longest = Math.max(...props.book.title.split(/\s+/).map(w => w.length), 1)
  const cap = props.book.title.length > 28 ? 10.5 : 13.5
  // 84cqw of content width; Dela Gothic One averages about 0.9em per letter.
  return `${Math.min(cap, 84 / (longest * 0.9)).toFixed(2)}cqw`
})
</script>

<template>
  <div
    class="cover relative aspect-[2/3] w-full overflow-hidden rounded-[3px_7px_7px_3px] border-2 border-ink-950 select-none"
    :style="{ 'background': style.bg, 'color': style.fg, '--accent': style.accent, '--ink': style.ink }"
    role="img"
    :aria-label="`Naslovnica: ${book.title}, ${book.authors}`"
  >
    <img
      v-if="book.coverUrl"
      :src="book.coverUrl"
      alt=""
      class="absolute inset-0 size-full object-cover"
      loading="lazy"
    >
    <template v-else>
      <!-- Motif, drawn as ink line with a flat accent wash -->
      <svg
        class="absolute inset-x-0 top-[34%] h-[58%] w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <!-- Backdrop shape per composition -->
        <circle
          v-if="style.variant === 1"
          cx="78"
          cy="82"
          r="44"
          fill="var(--accent)"
          fill-opacity=".45"
          stroke="var(--ink)"
          stroke-width="1.4"
        />
        <path
          v-else-if="style.variant === 2"
          d="M-10 70 110 18v26L-10 96Z"
          fill="var(--ink)"
          fill-opacity=".12"
        />
        <g
          :transform="transform"
          fill="none"
          stroke="var(--ink)"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <template v-if="style.motif === 'circuit'">
            <rect
              x="26"
              y="26"
              width="48"
              height="48"
              rx="4"
              fill="var(--accent)"
            />
            <rect
              x="38"
              y="38"
              width="24"
              height="24"
              rx="2"
            />
            <path d="M34 26V12M50 26V8M66 26V14M34 74v14M50 74v18M66 74v12M26 36H10M26 50H6M26 64H12M74 36h16M74 50h20M74 64h14" />
            <circle
              cx="34"
              cy="12"
              r="2.4"
              fill="var(--ink)"
            /><circle
              cx="66"
              cy="14"
              r="2.4"
              fill="var(--ink)"
            />
            <circle
              cx="12"
              cy="64"
              r="2.4"
              fill="var(--ink)"
            /><circle
              cx="90"
              cy="36"
              r="2.4"
              fill="var(--ink)"
            />
            <circle
              cx="50"
              cy="92"
              r="2.4"
              fill="var(--ink)"
            />
          </template>
          <template v-else-if="style.motif === 'terminal'">
            <rect
              x="14"
              y="18"
              width="72"
              height="58"
              rx="5"
              fill="var(--accent)"
            />
            <path d="M14 30h72" />
            <circle
              cx="22"
              cy="24"
              r="2"
              fill="var(--ink)"
            /><circle
              cx="29"
              cy="24"
              r="2"
              fill="var(--ink)"
            /><circle
              cx="36"
              cy="24"
              r="2"
              fill="var(--ink)"
            />
            <path
              d="M24 42l8 6-8 6M38 56h16"
              stroke-width="2.4"
            />
            <path
              d="M24 66h40M24 60h22"
              stroke-opacity=".5"
            />
            <path d="M40 76v10M60 76v10M30 90h40" />
          </template>
          <template v-else-if="style.motif === 'graph'">
            <path d="M50 16 26 42M50 16 74 42M26 42 14 70M26 42 38 70M74 42 62 70M74 42 88 70M38 70 30 92M62 70 70 92" />
            <circle
              cx="50"
              cy="16"
              r="7"
              fill="var(--accent)"
            />
            <circle
              cx="26"
              cy="42"
              r="6"
              fill="var(--accent)"
            /><circle
              cx="74"
              cy="42"
              r="6"
              fill="var(--ink)"
            />
            <circle
              cx="14"
              cy="70"
              r="5"
              fill="var(--accent)"
            /><circle
              cx="38"
              cy="70"
              r="5"
              fill="var(--ink)"
            />
            <circle
              cx="62"
              cy="70"
              r="5"
              fill="var(--accent)"
            /><circle
              cx="88"
              cy="70"
              r="5"
              fill="var(--accent)"
            />
            <circle
              cx="30"
              cy="92"
              r="4"
              fill="var(--ink)"
            /><circle
              cx="70"
              cy="92"
              r="4"
              fill="var(--accent)"
            />
          </template>
          <template v-else-if="style.motif === 'database'">
            <path
              d="M24 24v52c0 7 12 12 26 12s26-5 26-12V24"
              fill="var(--accent)"
            />
            <ellipse
              cx="50"
              cy="24"
              rx="26"
              ry="10"
              fill="var(--accent)"
            />
            <path d="M24 42c0 7 12 12 26 12s26-5 26-12M24 60c0 7 12 12 26 12s26-5 26-12" />
            <circle
              cx="66"
              cy="48"
              r="2.2"
              fill="var(--ink)"
            /><circle
              cx="66"
              cy="66"
              r="2.2"
              fill="var(--ink)"
            /><circle
              cx="66"
              cy="84"
              r="2.2"
              fill="var(--ink)"
            />
          </template>
          <template v-else-if="style.motif === 'moon'">
            <circle
              cx="62"
              cy="34"
              r="22"
              fill="var(--accent)"
            />
            <path
              d="M70 18a22 22 0 1 0 6 32 18 18 0 1 1-6-32Z"
              fill="var(--ink)"
              fill-opacity=".14"
              stroke="none"
            />
            <path
              d="M8 96V70h8v-8h6v8h8V56l6-8 6 8v14h8v-6h6v6h8V60h10v-8h6v8h8v36"
              fill="var(--ink)"
              fill-opacity=".85"
            />
            <path
              d="M40 66v6M60 76v6M80 70v6"
              stroke="var(--accent)"
            />
            <path
              d="M18 28l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5zM30 12l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"
              fill="var(--accent)"
              stroke-width="1"
            />
          </template>
          <template v-else-if="style.motif === 'geometry'">
            <circle
              cx="50"
              cy="52"
              r="34"
              fill="var(--accent)"
            />
            <path d="M50 14 84 76H16Z" />
            <path
              d="M50 14v62M16 76l51-31M84 76 33 45"
              stroke-dasharray="2 3"
            />
            <circle
              cx="50"
              cy="55"
              r="12"
            />
            <circle
              cx="50"
              cy="14"
              r="2.5"
              fill="var(--ink)"
            /><circle
              cx="84"
              cy="76"
              r="2.5"
              fill="var(--ink)"
            /><circle
              cx="16"
              cy="76"
              r="2.5"
              fill="var(--ink)"
            />
          </template>
          <template v-else-if="style.motif === 'knight'">
            <path d="M8 88h84M8 96h84" />
            <path
              d="M14 88h12v8H14zM38 88h12v8H38zM62 88h12v8H62z"
              fill="var(--ink)"
            />
            <path
              d="M34 84h34l-3-9c-2-8 2-14 6-22 4-8 3-18-4-26-6-6-14-9-21-9l-3-6-4 8c-6 4-9 10-12 16l-6 10c-1 3 1 5 4 5h5l6-4c3-1 6 0 6 3-1 6-8 10-11 16-2 5-2 10 0 14z"
              fill="var(--accent)"
            />
            <circle
              cx="48"
              cy="30"
              r="2.2"
              fill="var(--ink)"
            />
          </template>
          <template v-else-if="style.motif === 'column'">
            <rect
              x="30"
              y="16"
              width="40"
              height="8"
              rx="2"
              fill="var(--accent)"
            />
            <path d="M26 16c0-5 8-5 8 0M66 16c0-5 8-5 8 0" />
            <path d="M36 24v58M44 24v58M50 24v58M56 24v58M64 24v58" />
            <rect
              x="28"
              y="82"
              width="44"
              height="6"
              fill="var(--accent)"
            /><rect
              x="22"
              y="88"
              width="56"
              height="6"
            />
          </template>
          <template v-else-if="style.motif === 'feather'">
            <path
              d="M74 10C40 20 26 50 24 90c10-12 18-22 26-34 12-18 22-30 24-46Z"
              fill="var(--accent)"
            />
            <path d="M24 90C36 62 50 38 70 16M40 58l-10-4M46 48l-12-6M54 38l-12-8M34 70l-8-2" />
          </template>
          <template v-else>
            <path
              d="M50 14l5 15 15 5-15 5-5 15-5-15-15-5 15-5z"
              fill="var(--accent)"
            />
            <path
              d="M22 60l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM78 56l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"
              fill="var(--accent)"
            />
            <circle
              cx="70"
              cy="22"
              r="1.6"
              fill="var(--ink)"
            /><circle
              cx="30"
              cy="34"
              r="1.6"
              fill="var(--ink)"
            /><circle
              cx="60"
              cy="86"
              r="1.6"
              fill="var(--ink)"
            />
          </template>
        </g>
      </svg>

      <!-- Screentone shading toward the lower edge -->
      <div
        class="tone absolute inset-0"
        aria-hidden="true"
      />

      <div
        v-if="!bare"
        class="relative flex flex-col gap-[3cqw] p-[8cqw]"
      >
        <h3
          class="font-display line-clamp-4 pb-[0.08em] leading-[1.12] text-balance"
          :style="{ fontSize: titleSize }"
          lang="sl"
        >
          {{ book.title }}
        </h3>
        <p class="truncate text-[max(9px,6.4cqw)] leading-tight font-bold opacity-80">
          {{ firstAuthor }}
        </p>
      </div>
    </template>

    <!-- Spine fold and page edge -->
    <span
      class="pointer-events-none absolute inset-y-0 left-[5%] w-px bg-ink-950/30"
      aria-hidden="true"
    />
    <span
      class="pointer-events-none absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-ink-950/25 to-transparent"
      aria-hidden="true"
    />

    <slot />
  </div>
</template>

<style scoped>
.cover {
  container-type: inline-size;
}
.tone {
  color: var(--ink);
  background-image: radial-gradient(color-mix(in oklab, var(--ink) 30%, transparent) 1px, transparent 1.25px);
  background-size: 5px 5px;
  mask-image: linear-gradient(170deg, transparent 40%, #000 95%);
  opacity: 0.8;
}
</style>
