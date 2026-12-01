<script setup lang="ts">
interface Tower {
  x: number
  w: number
  top: number
  base?: number
  roof?: 'cone' | 'gothic'
  rh?: number
  ring?: number
}

/* The window uses a 420×700 viewBox with the waterline at y = 488. */
const GROUND = 432
const FOUNDATION = 442
const front: Tower[] = [
  { x: 112, w: 36, top: 284, rh: 130, ring: 300 },
  { x: 100, w: 10, top: 334, rh: 30 },
  { x: 42, w: 12, top: 360, base: 450, rh: 32 },
  { x: 70, w: 8, top: 370, base: 450, rh: 22 },
  { x: 158, w: 10, top: 340, rh: 36 },
  { x: 176, w: 12, top: 312, rh: 64 },
  { x: 230, w: 14, top: 300, rh: 54 },
  { x: 248, w: 22, top: 232, roof: 'gothic', rh: 46, ring: 250 },
  { x: 274, w: 12, top: 284, rh: 46 },
  { x: 290, w: 16, top: 298, rh: 52 },
  { x: 310, w: 10, top: 330, rh: 34 },
  { x: 350, w: 24, top: 352, base: 480, roof: 'gothic', rh: 34 },
  { x: 377, w: 9, top: 374, base: 468, rh: 26 },
]
const back: Tower[] = [
  { x: 204, w: 12, top: 296, base: 380, rh: 42 },
  { x: 220, w: 9, top: 322, base: 380, rh: 30 },
  { x: 262, w: 10, top: 270, base: 380, rh: 34 },
  { x: 300, w: 12, top: 288, base: 400, rh: 40 },
  { x: 324, w: 12, top: 318, base: 420, rh: 32 },
  { x: 86, w: 10, top: 330, base: 384, rh: 30 },
]

function teeth(x: number, w: number, y: number) {
  return Array.from(
    { length: Math.floor(w / 5) },
    (_, i) => `M${x + i * 5} ${y}h3v-4h-3Z`,
  ).join('')
}
function body(t: Tower) {
  const base = t.base ?? FOUNDATION
  const ring = t.ring
    ? `M${t.x - 4} ${t.ring}h${t.w + 8}v6h-${t.w + 8}Z${teeth(t.x - 4, t.w + 8, t.ring)}`
    : ''
  return `M${t.x} ${base}V${t.top}H${t.x + t.w}V${base}Z${ring}`
}
function roof(t: Tower) {
  const h = t.rh ?? t.w * 2
  if (t.roof === 'gothic') {
    const p = h * 0.45
    return (
      `M${t.x + 2} ${t.top}L${t.x + t.w / 2} ${t.top - h}L${t.x + t.w - 2} ${t.top}Z`
      + `M${t.x - 2} ${t.top}l2.5 -${p} 2.5 ${p}ZM${t.x + t.w - 3} ${t.top}l2.5 -${p} 2.5 ${p}Z${teeth(t.x - 2, t.w + 4, t.top)}`
    )
  }
  return `M${t.x - 3} ${t.top}Q${t.x + t.w * 0.38} ${t.top - h * 0.42} ${t.x + t.w / 2} ${t.top - h}Q${t.x + t.w * 0.62} ${t.top - h * 0.42} ${t.x + t.w + 3} ${t.top}Z`
}
/** Moonlight catches the left edge of each tower and roof (the moon hangs top left). */
function rim(t: Tower) {
  const h = t.rh ?? t.w * 2
  const base = (t.base ?? FOUNDATION) - 6
  const side = `M${t.x} ${t.top}h1.6V${base}h-1.6Z`
  if (t.roof === 'gothic')
    return `${side}M${t.x + t.w / 2} ${t.top - h}L${t.x + 2} ${t.top}h2Z`
  return `${side}M${t.x + t.w / 2} ${t.top - h}Q${t.x + t.w * 0.38} ${t.top - h * 0.42} ${t.x - 3} ${t.top}h3Q${t.x + t.w * 0.42} ${t.top - h * 0.4} ${t.x + t.w / 2} ${t.top - h}Z`
}

const halls = [
  'M36 450V384H112V442ZM34 384 46 371H104L114 384Z',
  `M148 ${FOUNDATION}V372H232V${FOUNDATION}ZM146 372 160 350H220L234 372Z`,
  `M228 ${FOUNDATION}V352H314V${FOUNDATION}Z${teeth(228, 86, 352)}`,
  'M314 449V392H330V477Z',
].join('')
const cliff
  = 'M34 488V446Q44 437 60 436L112 432H314L320 446 326 470 340 478 356 474 368 462 386 456V488Z'
const cliffFacets
  = 'M60 436 74 452 66 470 80 488M112 432 104 450 116 466 108 488M214 432 222 446 214 462 228 488M262 432 254 452 266 470 258 488M300 432 310 452 304 470'
const viaduct = `M300 424H386V432H300Z${Array.from({ length: 8 }, (_, i) => `M${300 + i * 11} 432h11v9a5.5 7 0 0 0-11 0Z`).join('')}`
const viaductPiers = Array.from(
  { length: 9 },
  (_, i) => `M${299 + i * 11} 432h3v52h-3Z`,
).join('')
const boathouse = 'M168 486V472H204V486ZM164 472 186 458 208 472Z'
const stair = 'M190 474 162 465 194 455 166 446 196 437'
const lamps = (
  [
    [190, 474],
    [162, 465],
    [194, 455],
    [166, 446],
    [196, 437],
  ] as const
).map(([x, y], i) => ({
  x,
  y,
  cycle: i === 2 ? '8s -4s' : i === 4 ? '9s -2s' : undefined,
}))
const hallWindows = [
  ...[156, 168, 180, 192, 204, 216].map(
    x => `M${x} 418V392L${x + 3} 385 ${x + 6} 392V418Z`,
  ),
  ...[44, 56, 68, 80, 92].map(x => `M${x} 406V396a2 2 0 0 1 4 0V406Z`),
]

const lights = (() => {
  const out: {
    x: number
    y: number
    w: number
    h: number
    cycle?: string
  }[] = []
  front.forEach((t, ti) => {
    if (t.w < 9) return
    const base = t.base ?? GROUND
    const cols
      = t.w >= 30
        ? [t.x + 6, t.x + t.w / 2 - 1.3, t.x + t.w - 9]
        : t.w >= 16
          ? [t.x + t.w * 0.22, t.x + t.w * 0.62]
          : [t.x + t.w / 2 - 1.3]
    for (
      let y = t.top + 10, row = 0;
      y < base - 12;
      y += 16 + ((ti + row) % 3) * 4, row++
    ) {
      cols.forEach((cx, c) => {
        const n = (ti * 37 + row * 53 + c * 29 + ti * row) % 9
        if (n < 4)
          out.push({
            x: cx,
            y,
            w: 2.6,
            h: 5.5,
            cycle:
                            n < 2
                              ? `${6 + ((ti + row) % 5)}s -${(ti * 1.7 + row * 0.9 + c).toFixed(1)}s`
                              : undefined,
          })
      })
    }
  })
  return out
})()
const arch = (l: { x: number, y: number, w: number, h: number }) =>
  `M${l.x} ${l.y + l.h}V${l.y + l.w / 2}a${l.w / 2} ${l.w / 2} 0 0 1 ${l.w} 0V${l.y + l.h}Z`
const reflections = [...lights, ...lamps.map(l => ({ ...l, x: l.x - 1 }))]
  .map(l => ({ x: l.x, y: 488 + (488 - l.y) * 0.5, cycle: l.cycle }))
  .filter(l => l.y < 660)
const stars = Array.from({ length: 52 }, (_, i) => ({
  x: 40 + ((i * 97) % 340),
  y: 36 + ((i * 53) % 280),
  r: i % 6 === 0 ? 1.7 : 0.9,
  cycle:
        i % 7 < 3
          ? `${(2.4 + (i % 6) * 0.45).toFixed(2)}s -${(i * 0.71).toFixed(2)}s`
          : undefined,
}))
const castle = useTemplateRef<HTMLElement>('castle')
const inView = useElementVisibility(castle)
const visibility = useDocumentVisibility()
</script>

<template>
  <div
    id="tower-window"
    ref="castle"
    class="castle-window"
    :class="{ 'lights-paused': !inView || visibility === 'hidden' }"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 420 700"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="cw-sky"
          x2="0"
          y2="1"
        >
          <stop stop-color="#060a20" />
          <stop
            offset=".45"
            stop-color="#16245a"
          />
          <stop
            offset=".7"
            stop-color="#3a4f86"
          />
        </linearGradient>
        <linearGradient
          id="cw-lake"
          x2="0"
          y2="1"
        >
          <stop stop-color="#22325f" />
          <stop
            offset="1"
            stop-color="#080c22"
          />
        </linearGradient>
        <linearGradient
          id="cw-stone"
          x2="1"
          y2="1"
        >
          <stop stop-color="#4d4668" />
          <stop
            offset="1"
            stop-color="#241f38"
          />
        </linearGradient>
        <radialGradient id="cw-halo">
          <stop
            stop-color="#fbeec2"
            stop-opacity=".45"
          />
          <stop
            offset="1"
            stop-color="#fbeec2"
            stop-opacity="0"
          />
        </radialGradient>
        <pattern
          id="cw-lead"
          width="28"
          height="44"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0 28 44M28 0 0 44"
            stroke="#c9c2e0"
            stroke-width=".8"
            fill="none"
          />
        </pattern>
        <clipPath id="cw-glass">
          <path
            d="M34 660V268C34 146 108 70 210 30 312 70 386 146 386 268V660Z"
          />
        </clipPath>
        <linearGradient
          id="cw-mist"
          x2="0"
          y2="1"
        >
          <stop
            stop-color="#a9bde8"
            stop-opacity="0"
          />
          <stop
            offset=".55"
            stop-color="#a9bde8"
            stop-opacity=".3"
          />
          <stop
            offset="1"
            stop-color="#a9bde8"
            stop-opacity="0"
          />
        </linearGradient>
        <linearGradient
          id="cw-rock"
          x2="0"
          y2="1"
        >
          <stop stop-color="#1d2858" />
          <stop
            offset=".35"
            stop-color="#121a3e"
          />
          <stop
            offset="1"
            stop-color="#070b20"
          />
        </linearGradient>
        <g id="cw-castle">
          <path
            :d="viaductPiers"
            fill="#111a3e"
          />
          <path
            :d="cliff"
            fill="url(#cw-rock)"
          />
          <path
            :d="cliffFacets"
            fill="none"
            stroke="#2a3870"
            stroke-opacity=".7"
            stroke-width="1.3"
          />
          <g fill="#0f1739">
            <path :d="viaduct" />
            <path :d="halls" />
            <path
              v-for="(t, i) in front"
              :key="i"
              :d="body(t) + roof(t)"
            />
            <path :d="boathouse" />
          </g>
          <g
            fill="#7890d4"
            opacity=".75"
          >
            <path
              v-for="(t, i) in front"
              :key="i"
              :d="rim(t)"
            />
            <path
              d="M146 372 160 350h2l-14 22ZM164 472 186 458v2l-19 12Z"
            />
          </g>
        </g>
      </defs>

      <path
        d="M14 660V262C14 128 96 44 210 6 324 44 406 128 406 262V660Z"
        fill="url(#cw-stone)"
      />
      <g clip-path="url(#cw-glass)">
        <rect
          width="420"
          height="660"
          fill="url(#cw-sky)"
        />
        <circle
          v-for="(s, i) in stars"
          :key="i"
          :cx="s.x"
          :cy="s.y"
          :r="s.r"
          fill="#f6ecc4"
          :class="{ twinkle: s.cycle }"
          :style="{ '--star-cycle': s.cycle }"
        />
        <circle
          cx="96"
          cy="128"
          r="92"
          fill="url(#cw-halo)"
        />
        <circle
          cx="96"
          cy="128"
          r="25"
          fill="#fbeec2"
        />
        <g
          fill="#e3d29e"
          opacity=".5"
        >
          <circle
            cx="88"
            cy="122"
            r="5"
          />
          <circle
            cx="104"
            cy="136"
            r="3.5"
          />
        </g>
        <path
          d="M34 392 66 360 104 380 150 334 198 368 246 330 296 372 340 344 386 362V488H34Z"
          fill="#34478c"
        />
        <path
          d="M34 424Q92 390 152 408T272 396 386 404V488H34Z"
          fill="#2a3b7a"
        />
        <g fill="#243270">
          <path
            v-for="(t, i) in back"
            :key="i"
            :d="body(t) + roof(t)"
          />
        </g>
        <rect
          x="20"
          y="372"
          width="380"
          height="96"
          fill="url(#cw-mist)"
        />
        <rect
          y="488"
          width="420"
          height="172"
          fill="url(#cw-lake)"
        />
        <use
          href="#cw-castle"
          transform="translate(0 488) scale(1 -.5) translate(0 -488)"
          opacity=".4"
        />
        <g
          fill="#ffcf7a"
          opacity=".26"
        >
          <rect
            v-for="(l, i) in reflections"
            :key="i"
            :x="l.x"
            :y="l.y"
            width="2.4"
            height="8"
            :class="{ 'light-cycle': l.cycle }"
            :style="{ '--light-cycle': l.cycle }"
          />
        </g>
        <path
          d="M82 498h28m-36 14h44m-30 16h20m-26 18h32"
          stroke="#fbeec2"
          stroke-opacity=".3"
          stroke-width="2"
        />
        <path
          d="M60 530h40m80 10h50m60 20h40M90 590h60m120 14h50M50 630h70"
          stroke="#9fb1e0"
          stroke-opacity=".14"
        />
        <use href="#cw-castle" />
        <g fill="#ffcf7a">
          <path
            v-for="(l, i) in lights"
            :key="i"
            :d="arch(l)"
            :class="{ 'light-cycle': l.cycle }"
            :style="{ '--light-cycle': l.cycle }"
          />
          <path
            v-for="(d, i) in hallWindows"
            :key="`h${i}`"
            :d="d"
            :opacity="i === 3 || i === 8 ? 0.4 : 1"
          />
          <path d="M182 486v-8a4 4 0 0 1 8 0v8Z" />
        </g>
        <path
          :d="stair"
          fill="none"
          stroke="#ffcf7a"
          stroke-opacity=".35"
          stroke-width="1.2"
        />
        <g fill="#ffd98a">
          <circle
            v-for="(l, i) in lamps"
            :key="i"
            :cx="l.x"
            :cy="l.y"
            r="1.7"
            :class="{ 'light-cycle': l.cycle }"
            :style="{ '--light-cycle': l.cycle }"
          />
        </g>
        <rect
          x="20"
          y="470"
          width="380"
          height="34"
          fill="url(#cw-mist)"
          opacity=".7"
        />
        <g class="boats">
          <g
            v-for="(b, i) in [
              [150, 590],
              [190, 606],
              [232, 596],
              [268, 618],
            ]"
            :key="i"
            :transform="`translate(${b[0]} ${b[1]})`"
          >
            <path
              d="M-9 0h18l-4 4h-10Z"
              fill="#0a0f26"
            />
            <path
              d="M3 0v-7"
              stroke="#0a0f26"
            />
            <circle
              cx="3"
              cy="-8"
              r="1.8"
              fill="#ffd27e"
            />
            <path
              d="M1 6h4"
              stroke="#ffd27e"
              stroke-opacity=".5"
            />
          </g>
        </g>
        <rect
          width="420"
          height="660"
          fill="url(#cw-lead)"
          opacity=".08"
        />
      </g>
      <g
        fill="none"
        stroke="#2a2440"
        stroke-width="4"
      >
        <path d="M210 32v628M34 300h352M34 548h352" />
        <path
          d="M34 300C40 196 118 136 210 128 302 136 380 196 386 300"
        />
        <circle
          cx="210"
          cy="84"
          r="26"
        />
        <path
          d="M210 64a10 10 0 0 1 0 20 10 10 0 0 1 0-20m-20 20a10 10 0 0 1 20 0 10 10 0 0 1-20 0m20 0a10 10 0 0 1 20 0 10 10 0 0 1-20 0m0 0a10 10 0 0 1 0 20 10 10 0 0 1 0-20"
          stroke-width="2.5"
        />
      </g>
      <path
        d="M34 660V268C34 146 108 70 210 30 312 70 386 146 386 268V660"
        fill="none"
        stroke="#7a6f99"
        stroke-width="1.5"
      />
      <path
        d="M0 652h420v18H0z"
        fill="#5a5277"
      />
      <path
        d="M0 652h420"
        stroke="#9187b3"
        stroke-width="2"
      />
      <path
        d="M6 670h408l-10 22H16Z"
        fill="#1d1930"
      />
    </svg>

    <div class="cat">
      <svg viewBox="0 0 110 90">
        <path
          class="tail"
          d="M70 84C92 86 102 76 99 62 97 55 91 54 89 59"
          fill="none"
          stroke="#09080e"
          stroke-width="7"
          stroke-linecap="round"
        />
        <path
          d="M30 88C18 88 16 64 25 50 32 40 46 37 55 39 67 42 75 55 75 71 75 84 68 88 60 88Z"
          fill="#09080e"
          stroke="#2b2846"
          stroke-width="1.2"
        />
        <g class="cat-head">
          <path
            d="M37 24 34 6 47 17ZM63 24 66 6 53 17Z"
            fill="#09080e"
            stroke="#2b2846"
            stroke-width="1.2"
          />
          <path
            d="M35 34C35 22 43 15 50 15S65 22 65 34 58 49 50 49 35 44 35 34Z"
            fill="#09080e"
            stroke="#2b2846"
            stroke-width="1.2"
          />
          <g class="cat-eyes">
            <ellipse
              cx="44"
              cy="32"
              rx="3.4"
              ry="3.8"
              fill="#f3c64a"
            />
            <ellipse
              cx="56"
              cy="32"
              rx="3.4"
              ry="3.8"
              fill="#f3c64a"
            />
            <ellipse
              cx="44"
              cy="32"
              rx="1"
              ry="3.1"
              fill="#09080e"
            />
            <ellipse
              cx="56"
              cy="32"
              rx="1"
              ry="3.1"
              fill="#09080e"
            />
          </g>
          <path
            d="M48 40h4l-2 2Z"
            fill="#c98a96"
          />
          <path
            d="M40 41 27 39m13 4-13 3m33-5 13-2m-13 4 13 3"
            stroke="#6d6890"
            stroke-width=".7"
          />
        </g>
      </svg>
    </div>

    <div class="owl">
      <svg viewBox="0 0 80 104">
        <path
          d="M40 18C62 18 70 42 68 64 66 86 54 98 40 98S14 86 12 64 18 18 40 18Z"
          fill="#f2f0ea"
          stroke="#7d786c"
          stroke-width="1.2"
        />
        <path
          d="M14 46C5 64 9 86 25 96 22 78 22 60 27 46ZM66 46C75 64 71 86 55 96 58 78 58 60 53 46Z"
          fill="#dcd7cb"
          stroke="#7d786c"
          stroke-width="1"
        />
        <path
          d="M17 60l3 2 3-2m-5 10 3 2 3-2m-3 10 3 2 3-2m33-22 3 2 3-2m-5 10 3 2 3-2m-6 10 3 2 3-2M34 66l3 2 3-2m2 8 3 2 3-2m-14 6 3 2 3-2"
          fill="none"
          stroke="#5c574d"
          stroke-width="1.3"
          stroke-linecap="round"
        />
        <g class="owl-head">
          <path
            d="M40 25C53 21 61 30 59 42 57 53 48 57 40 55 32 57 23 53 21 42 19 30 27 21 40 25Z"
            fill="#fbfaf6"
            stroke="#c9c4b6"
          />
          <g class="owl-eyes">
            <circle
              cx="32"
              cy="40"
              r="5.6"
              fill="#f2c230"
            />
            <circle
              cx="48"
              cy="40"
              r="5.6"
              fill="#f2c230"
            />
            <circle
              cx="32"
              cy="40"
              r="2.8"
              fill="#1a140c"
            />
            <circle
              cx="48"
              cy="40"
              r="2.8"
              fill="#1a140c"
            />
            <circle
              cx="33"
              cy="39"
              r=".9"
              fill="#fff"
            />
            <circle
              cx="49"
              cy="39"
              r=".9"
              fill="#fff"
            />
          </g>
          <path
            d="M40 44 37.4 47 40 52 42.6 47Z"
            fill="#3c3324"
          />
        </g>
        <path
          d="M31 97v6m3-6v6m-6-6v6m21-6v6m3-6v6m-6-6v6"
          stroke="#3c3324"
          stroke-width="1.6"
          stroke-linecap="round"
        />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.castle-window {
    position: relative;
    width: 100%;
    aspect-ratio: 420/700;
}
.castle-window > svg {
    display: block;
    width: 100%;
    height: 100%;
    filter: drop-shadow(0 30px 40px #04061299);
}
.twinkle {
    animation: twinkle var(--star-cycle) ease-in-out infinite;
}
.light-cycle {
    animation: light-cycle var(--light-cycle) ease-in-out infinite;
}
.lights-paused :is(.twinkle, .light-cycle) {
    animation-play-state: paused;
}
.boats {
    animation: row 60s linear infinite alternate;
}
.cat {
    position: absolute;
    right: 5%;
    bottom: 7.4%;
    width: 24%;
}
.cat svg,
.owl svg {
    display: block;
    width: 100%;
    overflow: visible;
}
.tail {
    transform-origin: 70px 84px;
    animation: swish 4s ease-in-out infinite alternate;
}
.cat-eyes,
.owl-eyes {
    transform-box: fill-box;
    transform-origin: center;
    animation: blink 7s linear infinite;
}
.owl-eyes {
    animation-duration: 9s;
    animation-delay: -3s;
}
.cat-head {
    transform-origin: 50px 46px;
    animation: watch 36s ease-in-out infinite;
}
.owl-head {
    transform-origin: 40px 52px;
    animation: look 11s ease-in-out infinite;
}
.owl {
    position: absolute;
    left: 42%;
    top: -8%;
    width: 15%;
}
@keyframes twinkle {
    0%,
    74%,
    100% {
        opacity: 0.35;
    }
    33% {
        opacity: 1;
    }
}
@keyframes light-cycle {
    0%,
    18%,
    100% {
        opacity: 1;
    }
    43%,
    54% {
        opacity: 0.15;
    }
    76% {
        opacity: 0.87;
    }
}
@keyframes row {
    to {
        transform: translate(-26px, 6px);
    }
}
@keyframes swish {
    from {
        transform: rotate(-10deg);
    }
    to {
        transform: rotate(14deg);
    }
}
@keyframes blink {
    0%,
    46%,
    49%,
    100% {
        transform: scaleY(1);
    }
    47.5% {
        transform: scaleY(0.1);
    }
}
@keyframes look {
    0%,
    30%,
    100% {
        transform: none;
    }
    36%,
    52% {
        transform: rotate(-14deg);
    }
    60%,
    78% {
        transform: rotate(12deg);
    }
}
@keyframes watch {
    0%,
    48%,
    74%,
    100% {
        transform: none;
    }
    52%,
    70% {
        transform: translate(1px, -1px) rotate(-10deg);
    }
}
</style>
