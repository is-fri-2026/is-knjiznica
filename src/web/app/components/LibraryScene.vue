<script setup lang="ts">
/**
 * The night library, drawn like a 2D anime background: an arched window with the moon,
 * cel-coloured spines on tall shelves, a ladder, a reading desk under a lamp and a cat on
 * the sill. Pure SVG, deterministic (seeded) so SSR and the browser draw the same shelves.
 */
const props = withDefaults(defineProps<{ glow?: string, animated?: boolean, /** Extra wall above for tall panels. */ tall?: boolean }>(), { glow: '#8b7cff', animated: true, tall: false })
const uid = useId()
const ref = (name: string) => `url(#${uid}-${name})`
const viewBox = computed(() => (props.tall ? '0 -200 1200 800' : '0 0 1200 600'))

const INK = '#0a0816'
const spineColors = ['#ff9db5', '#7fdcff', '#c4a3ff', '#ffd86b', '#8ef0c2', '#ff8a6b', '#5f7bff', '#f6f3ea', '#ff6a9f', '#3a3170']

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Spine { x: number, y: number, w: number, h: number, fill: string, band: boolean, tilt: number }

/** Fills one shelf row with standing books, an occasional lean and a gap. */
function shelfRow(x0: number, x1: number, floorY: number, rand: () => number) {
  const spines: Spine[] = []
  let x = x0 + 6
  while (x < x1 - 14) {
    if (rand() < 0.07) {
      x += 18 + rand() * 20
      continue
    }
    const w = 13 + Math.round(rand() * 14)
    if (x + w > x1 - 4) break
    const h = 50 + Math.round(rand() * 26)
    const tilt = rand() < 0.06 ? 8 + rand() * 6 : 0
    spines.push({ x, y: floorY - h, w, h, fill: spineColors[Math.floor(rand() * spineColors.length)]!, band: rand() < 0.55, tilt })
    x += w + (tilt ? 8 : 1)
  }
  return spines
}

const rows = [-92, 0, 92, 184, 276, 368, 460]
const shelves = computed(() => {
  const rand = rng(1979)
  return {
    left: rows.flatMap(y => shelfRow(18, 318, y, rand)),
    right: rows.flatMap(y => shelfRow(882, 1182, y, rand)),
  }
})

const sparkles = [
  { x: 520, y: 300, s: 1, d: 0 }, { x: 610, y: 380, s: 0.7, d: 1.2 }, { x: 700, y: 260, s: 0.8, d: 2.1 },
  { x: 560, y: 460, s: 0.6, d: 0.6 }, { x: 760, y: 470, s: 0.9, d: 1.7 }, { x: 420, y: 520, s: 0.5, d: 2.6 },
  { x: 840, y: 360, s: 0.6, d: 3.1 }, { x: 360, y: 300, s: 0.7, d: 0.3 },
]
const stars: Array<[number, number]> = [[470, 110], [520, 70], [560, 190], [720, 90], [745, 230], [690, 300], [480, 260], [600, 60]]
</script>

<template>
  <svg
    :viewBox="viewBox"
    preserveAspectRatio="xMidYMid slice"
    class="scene block size-full"
    :class="{ animated }"
    role="img"
    aria-label="Ilustracija: nočna knjižnica z lunarnim oknom, policami knjig in mačko na oknu"
  >
    <defs>
      <linearGradient
        :id="`${uid}-wall`"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0"
          stop-color="#1d1546"
        />
        <stop
          offset="1"
          stop-color="#0f0c1d"
        />
      </linearGradient>
      <linearGradient
        :id="`${uid}-sky`"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0"
          stop-color="#232a7a"
        />
        <stop
          offset=".65"
          stop-color="#4b47c2"
        />
        <stop
          offset="1"
          stop-color="#8b6fd6"
        />
      </linearGradient>
      <radialGradient :id="`${uid}-moonglow`">
        <stop
          offset="0"
          stop-color="#fff4c9"
          stop-opacity=".55"
        />
        <stop
          offset="1"
          stop-color="#fff4c9"
          stop-opacity="0"
        />
      </radialGradient>
      <radialGradient
        :id="`${uid}-lamp`"
        cx=".5"
        cy=".3"
      >
        <stop
          offset="0"
          stop-color="#ffd27a"
          stop-opacity=".55"
        />
        <stop
          offset="1"
          stop-color="#ffb347"
          stop-opacity="0"
        />
      </radialGradient>
      <linearGradient
        :id="`${uid}-beam`"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0"
          :stop-color="glow"
          stop-opacity=".28"
        />
        <stop
          offset="1"
          :stop-color="glow"
          stop-opacity="0"
        />
      </linearGradient>
      <pattern
        :id="`${uid}-tone`"
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
      >
        <circle
          cx="3.5"
          cy="3.5"
          r="1.1"
          fill="#ffffff"
          fill-opacity=".09"
        />
      </pattern>
      <pattern
        :id="`${uid}-tone-dark`"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <circle
          cx="3"
          cy="3"
          r="1.1"
          :fill="INK"
          fill-opacity=".35"
        />
      </pattern>
      <clipPath :id="`${uid}-window`">
        <path d="M440 420V190a160 160 0 0 1 320 0v230Z" />
      </clipPath>
    </defs>

    <!-- Wall and floor -->
    <rect
      y="-200"
      width="1200"
      height="800"
      :fill="ref('wall')"
    />
    <rect
      y="-200"
      width="1200"
      height="800"
      :fill="ref('tone')"
    />
    <!-- Ceiling beam and a hanging lantern (seen only on tall panels) -->
    <g
      :stroke="INK"
      stroke-width="2.5"
    >
      <rect
        x="0"
        y="-200"
        width="1200"
        height="34"
        fill="#2d2459"
      />
      <path d="M600 -166v60" />
      <path
        d="M582 -106h36l-6 12h-24Z"
        fill="#2d2459"
      />
      <path
        d="M586 -94h28l6 44h-40Z"
        fill="#ffd27a"
        class="lamp-glow"
      />
      <path
        d="M600 -94v44M590 -72h20"
        stroke-width="1.5"
      />
      <path
        d="M580 -50h40l-6 8h-28Z"
        fill="#2d2459"
      />
    </g>
    <circle
      cx="600"
      cy="-72"
      r="70"
      :fill="ref('moonglow')"
      opacity=".6"
    />
    <path
      d="M0 500h1200v100H0z"
      fill="#16112e"
    />
    <g
      :stroke="INK"
      stroke-width="2"
      opacity=".7"
    >
      <path d="M0 500h1200M600 500 330 600M600 500 870 600M600 500 80 600M600 500 1120 600M600 500v100" />
    </g>

    <!-- Window: sky, moon, stars, rooftops -->
    <g :clip-path="ref('window')">
      <rect
        x="430"
        y="20"
        width="340"
        height="420"
        :fill="ref('sky')"
      />
      <circle
        cx="650"
        cy="150"
        r="130"
        :fill="ref('moonglow')"
      />
      <circle
        cx="650"
        cy="150"
        r="44"
        fill="#fff4c9"
        :stroke="INK"
        stroke-width="2.5"
      />
      <path
        d="M632 136a10 10 0 1 0 1 .1M664 168a6 6 0 1 0 1 .1"
        fill="#f2e2a8"
        stroke="none"
      />
      <g fill="#fff4c9">
        <path
          v-for="([x, y], i) in stars"
          :key="i"
          class="twinkle"
          :style="{ animationDelay: `${i * 0.7}s` }"
          :d="`M${x} ${y - 5}l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4z`"
        />
      </g>
      <path
        d="M430 420v-62h26v-20h18v20h30v-38l20-18 20 18v28h34v-16h22v16h40v-30h24v-14h12v14h24v40h40v62z"
        fill="#120d2c"
        :stroke="INK"
        stroke-width="2"
      />
      <g fill="#ffd27a">
        <rect
          x="532"
          y="350"
          width="6"
          height="8"
        /><rect
          x="616"
          y="372"
          width="6"
          height="8"
        /><rect
          x="700"
          y="364"
          width="6"
          height="8"
        />
      </g>
    </g>
    <!-- Window frame -->
    <g
      fill="none"
      :stroke="INK"
      stroke-linejoin="round"
    >
      <path
        d="M440 420V190a160 160 0 0 1 320 0v230Z"
        stroke-width="16"
        stroke="#2d2459"
      />
      <path
        d="M440 420V190a160 160 0 0 1 320 0v230Z"
        stroke-width="3"
      />
      <path
        d="M600 30v390M440 262h320M440 342h320"
        stroke="#2d2459"
        stroke-width="9"
      />
      <path
        d="M600 30v390M440 262h320M440 342h320"
        stroke-width="2.5"
      />
      <path
        d="M424 190a176 176 0 0 1 352 0"
        stroke-width="2.5"
      />
    </g>
    <!-- Moonbeam across the floor -->
    <path
      d="M444 420h312l210 180H234Z"
      :fill="ref('beam')"
      class="beam"
    />
    <!-- Sill and cat -->
    <rect
      x="414"
      y="418"
      width="372"
      height="16"
      rx="3"
      fill="#2d2459"
      :stroke="INK"
      stroke-width="2.5"
    />
    <g :fill="INK">
      <path d="M690 418c-4-18 2-34 14-42l-2-14 9 9c5-2 10-2 15 0l9-9-2 14c10 8 14 22 11 42Z" />
      <path
        d="M744 418c18 0 22 8 18 22-3 10 2 16 10 18"
        fill="none"
        :stroke="INK"
        stroke-width="7"
        stroke-linecap="round"
      />
      <circle
        cx="711"
        cy="384"
        r="2.2"
        fill="#ffd23f"
      /><circle
        cx="727"
        cy="384"
        r="2.2"
        fill="#ffd23f"
      />
    </g>

    <!-- Shelves -->
    <g
      v-for="side in (['left', 'right'] as const)"
      :key="side"
    >
      <rect
        :x="side === 'left' ? 4 : 868"
        y="-180"
        width="328"
        height="682"
        fill="#241c48"
        :stroke="INK"
        stroke-width="3"
      />
      <rect
        :x="side === 'left' ? 4 : 868"
        y="-180"
        width="328"
        height="682"
        :fill="ref('tone-dark')"
      />
      <g
        v-for="y in rows"
        :key="y"
      >
        <rect
          :x="side === 'left' ? 14 : 878"
          :y="y - 80"
          width="308"
          height="80"
          fill="#140f2e"
        />
      </g>
      <g
        :stroke="INK"
        stroke-width="2"
        stroke-linejoin="round"
      >
        <g
          v-for="(s, i) in shelves[side]"
          :key="i"
          :transform="s.tilt ? `rotate(${s.tilt} ${s.x} ${s.y + s.h})` : undefined"
        >
          <rect
            :x="s.x"
            :y="s.y"
            :width="s.w"
            :height="s.h"
            :fill="s.fill"
            rx="1.5"
          />
          <path
            v-if="s.band"
            :d="`M${s.x} ${s.y + 9}h${s.w}M${s.x} ${s.y + s.h - 10}h${s.w}`"
          />
          <path
            :d="`M${s.x + s.w / 2} ${s.y + 18}v${Math.max(8, s.h - 40)}`"
            stroke-width="1.4"
            stroke-opacity=".55"
          />
        </g>
      </g>
      <g
        v-for="y in rows"
        :key="`b${y}`"
      >
        <rect
          :x="side === 'left' ? 4 : 868"
          :y="y"
          width="328"
          height="12"
          fill="#3a2f72"
          :stroke="INK"
          stroke-width="2.5"
        />
      </g>
      <rect
        :x="side === 'left' ? 0 : 862"
        y="-190"
        width="340"
        height="16"
        fill="#3a2f72"
        :stroke="INK"
        stroke-width="2.5"
      />
    </g>

    <!-- Ladder against the left shelf -->
    <g
      :stroke="INK"
      stroke-width="2.5"
      stroke-linecap="round"
    >
      <path
        d="M262 500 304 46M302 500 344 46"
        stroke="#a0714a"
        stroke-width="9"
      />
      <path
        d="M262 500 304 46M302 500 344 46"
        fill="none"
      />
      <path
        v-for="k in 10"
        :key="k"
        :d="`M${262 + k * 3.9} ${500 - k * 42}h40`"
        stroke="#a0714a"
        stroke-width="6"
      />
      <path
        v-for="k in 10"
        :key="`r${k}`"
        :d="`M${262 + k * 3.9} ${500 - k * 42}h40`"
      />
    </g>

    <!-- Reading desk, lamp, open book, stack, tea -->
    <ellipse
      cx="500"
      cy="470"
      rx="190"
      ry="120"
      :fill="ref('lamp')"
      class="lamp-glow"
    />
    <g
      :stroke="INK"
      stroke-width="2.5"
      stroke-linejoin="round"
    >
      <path
        d="M330 552h540l40 48H290Z"
        fill="#6b4a33"
      />
      <path
        d="M330 552h540"
        stroke-width="3"
      />
      <path
        d="M470 552v-12h40v12"
        fill="#2d2459"
      />
      <path
        d="M490 540V478l-24-24"
        fill="none"
        stroke-width="5"
        stroke="#2d2459"
      />
      <path
        d="M490 540V478l-24-24"
        fill="none"
      />
      <path
        d="M432 470l20-38h42l18 32Z"
        fill="#3ee0a8"
      />
      <path d="M452 432h42" />
      <path
        d="M560 552c18-10 42-12 62-4 20-8 44-6 62 4"
        fill="#f6f3ea"
      />
      <path d="M622 548v-2" />
      <path
        d="M576 540c12-4 26-4 38 0M630 540c12-4 26-4 38 0"
        stroke-width="1.4"
      />
      <rect
        x="720"
        y="530"
        width="96"
        height="11"
        fill="#ff9db5"
      /><rect
        x="726"
        y="519"
        width="84"
        height="11"
        fill="#7fdcff"
      /><rect
        x="716"
        y="508"
        width="92"
        height="11"
        fill="#ffd86b"
      />
      <path
        d="M842 552v-26h28v26Z"
        fill="#f6f3ea"
      /><path
        d="M870 532c10 0 10 14 0 14"
        fill="none"
      />
      <path
        class="steam"
        d="M852 518c-6-8 6-12 0-20M862 516c-6-8 6-12 0-20"
        fill="none"
        stroke="#cfcae8"
        stroke-width="2"
        stroke-linecap="round"
      />
    </g>

    <!-- Dust in the moonlight -->
    <g fill="#fff4c9">
      <path
        v-for="(p, i) in sparkles"
        :key="i"
        class="mote"
        :style="{ animationDelay: `${p.d}s` }"
        :transform="`translate(${p.x} ${p.y}) scale(${p.s})`"
        d="M0-7l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"
      />
    </g>
  </svg>
</template>

<style scoped>
.animated .twinkle { animation: twinkle 3.6s ease-in-out infinite; }
.animated .mote { animation: mote 6s ease-in-out infinite; transform-box: fill-box; }
.animated .steam { animation: steam 4s ease-in-out infinite; }
.animated .lamp-glow { animation: lamp 5s ease-in-out infinite; }
.beam { transition: fill 600ms var(--ease-out-expo); mix-blend-mode: screen; }
@keyframes twinkle { 0%, 100% { opacity: 1 } 50% { opacity: .25 } }
@keyframes mote { 0%, 100% { opacity: 0; translate: 0 6px } 40%, 60% { opacity: .9; translate: 0 -6px } }
@keyframes steam { 0%, 100% { opacity: .2; translate: 0 2px } 50% { opacity: .8; translate: 0 -4px } }
@keyframes lamp { 0%, 100% { opacity: .85 } 50% { opacity: 1 } }
</style>
