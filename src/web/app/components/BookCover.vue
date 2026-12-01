<script setup lang="ts">
const props = defineProps<{
  book: {
    id: number
    title: string
    authors: string
    genre?: string | null
    coverUrl?: string | null
  }
  bare?: boolean
}>()
const binding = computed(() => coverStyle(props.book))
const failedUrl = ref('')
const titleSize = computed(() =>
  Math.min(
    props.book.title.length > 35 ? 9 : 12,
    132
    / Math.max(1, ...props.book.title.split(/\s+/).map(w => w.length)),
  ),
)
const leafAngles = [-58, -35, -13, 13, 35, 58]
</script>

<template>
  <div
    class="binding"
    :style="{ backgroundColor: binding.bg }"
    :aria-hidden="$slots.default ? undefined : true"
  >
    <img
      v-if="book.coverUrl && book.coverUrl !== failedUrl"
      :src="book.coverUrl"
      alt=""
      class="scan"
      loading="lazy"
      @error="failedUrl = book.coverUrl"
    >
    <template v-else>
      <svg
        viewBox="0 0 160 216"
        preserveAspectRatio="none"
        focusable="false"
        aria-hidden="true"
        class="foil"
      >
        <g
          fill="none"
          stroke="currentColor"
        >
          <path
            d="M12 5h142v206H12z"
            opacity=".8"
          />
          <path
            d="M16 9h134v198H16z"
            stroke-width=".6"
            opacity=".65"
          />
          <g
            v-for="(at, i) in [
              'translate(16 9)',
              'translate(150 9) scale(-1 1)',
              'translate(16 207) scale(1 -1)',
              'translate(150 207) scale(-1 -1)',
            ]"
            :key="i"
            :transform="at"
          >
            <path
              d="M0 19Q1 3 19 0M3 11q8 1 4-5 8 3 9-3M1 22l3-3 3 1-3 2Z"
            />
          </g>
        </g>
        <g
          transform="translate(82 135)"
          fill="none"
          stroke="currentColor"
          stroke-width="1.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M0-44C26-40 42-19 42 1c0 25-18 40-42 45-24-5-42-20-42-45 0-20 16-41 42-45Z"
            stroke-width=".75"
            opacity=".6"
          />
          <g v-if="binding.motif === 'orbit'">
            <circle r="26" />
            <ellipse
              rx="12"
              ry="27"
              transform="rotate(32)"
            />
            <ellipse
              rx="27"
              ry="10"
              transform="rotate(-27)"
            />
            <circle
              r="3"
              fill="currentColor"
            />
            <path d="M-25 21 24-23M-14 33h28m-19 4h24M0 28v5" />
            <circle
              cx="23"
              cy="-19"
              r="3"
            />
          </g>
          <g v-else-if="binding.motif === 'moon'">
            <path
              d="M11-31A18 18 0 1 0 22-6 16 16 0 0 1 11-31Z"
              fill="currentColor"
            />
            <path
              d="m-34 25 21-24 13 14L9 5l26 22m-44-13 9 1m6 0 3-10m-43 26q18-6 34-1t30 0"
            />
            <path d="m-21-19 1-3 1 3 3 1-3 1-1 3-1-3-3-1Z" />
          </g>
          <g v-else-if="binding.motif === 'castle'">
            <path
              d="M-32 25q25-7 63 0M-25 17v-30h10v30m4 0v-45h14v45m5-4v-27h13v30m-50 4h60M-28-13l8-12 8 12zm15-16 9-12 9 12zm18 15 9-13 9 13z"
            />
            <path
              d="M-21-7v5m4 4v5m11-28v5m6-5v5m12 6v5m6-5v5M-8 17V8q5-7 9 0v9"
            />
          </g>
          <g v-else-if="binding.motif === 'knight'">
            <path
              d="M-18 25h38l-3-8-5-4q7-11 9-21 1-18-14-23l-5-4-1 7q-14 4-19 17l-5 5q0 7 6 6l12-5Q-4 0-13 13l-2 6Z"
              fill="currentColor"
              fill-opacity=".26"
            />
            <path
              d="M2-22q15 0 12 20M-17 19h33M-21 29h43M-11-12l4-1"
            />
            <circle
              cx="-4"
              cy="-18"
              r="1.6"
              fill="currentColor"
            />
          </g>
          <g v-else-if="binding.motif === 'quill'">
            <path
              d="M-22 28Q-20-24 24-33 22 4-13 18Z"
              fill="currentColor"
              fill-opacity=".2"
            />
            <path
              d="M-26 34Q-10 4 22-30M-16 15l-1-15m8 6-1-17m8 8 0-18m-10 29 18-3m-9-6 17-5m-9-4 14-4M-11 32h33"
            />
          </g>
          <g v-else>
            <path
              d="M-6 28q6-10 4-35l6-14q-1 23 0 35l5 14m-21 3q12-6 24 0"
            />
            <g
              v-for="angle in leafAngles"
              :key="angle"
              :transform="`rotate(${angle} 0 7)`"
            >
              <path d="M0 7q-1-20 0-38m0 23-8-8m8 1 8-8" />
              <path
                d="M0-31q-7 4 0 12 7-7 0-12m-9 12q-2 6 7 9-1-8-7-9m18-6q1 7-7 11 0-8 7-11"
                fill="currentColor"
                fill-opacity=".6"
              />
            </g>
          </g>
          <g stroke-width=".8">
            <path
              d="m-29-28 1-3 1 3 3 1-3 1-1 3-1-3-3-1zM31 10l1-3 1 3 3 1-3 1-1 3-1-3-3-1z"
            />
            <circle
              cx="23"
              cy="-32"
              r="1.3"
            />
            <circle
              cx="-31"
              cy="14"
              r="1"
            />
          </g>
        </g>
      </svg>
      <span
        v-if="!bare"
        class="cover-title"
        :style="{ fontSize: titleSize + 'cqw' }"
      >{{ book.title }}</span>
      <span
        v-if="!bare"
        class="cover-author"
      >{{
        book.authors.split(",")[0]
      }}</span>
    </template>
    <slot />
  </div>
</template>

<style scoped>
.binding {
    position: relative;
    isolation: isolate;
    container-type: inline-size;
    width: 100%;
    aspect-ratio: 160/216;
    overflow: hidden;
    border-radius: 3px 4px 4px 3px;
    border: 1px solid #211b15;
    box-shadow:
        inset 4px 0 0 #0003,
        inset 6px 0 0 #ffe9ae2f,
        inset -2px 0 0 #0003;
    color: #e7ca91;
}
.foil,
.scan {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
}
.scan {
    object-fit: cover;
}
.cover-title,
.cover-author {
    position: absolute;
    left: 12%;
    right: 8%;
    text-align: center;
}
.cover-title {
    top: 11%;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font: 400 12cqw/1.05 var(--font-display);
    color: #ffebbe;
    overflow-wrap: anywhere;
    text-wrap: balance;
}
.cover-author {
    bottom: 9%;
    font-size: 5.5cqw;
    line-height: 1.15;
    letter-spacing: 0.03em;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
</style>
