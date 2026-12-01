<script setup lang="ts">
defineProps<{ contained?: boolean }>()

const spineColors = [
  '#6e1f23',
  '#1f3b33',
  '#2a3463',
  '#8a5a2b',
  '#4a1e3a',
  '#285046',
  '#3b2b5a',
  '#7a4a24',
]
const spines = Array.from({ length: 13 }, (_, i) => ({
  x: 4 + i * 11.4,
  w: 8 + ((i * 7) % 4),
  h: 62 + ((i * 29) % 30),
  c: spineColors[(i * 5) % spineColors.length],
  tilt: i === 9 ? -9 : 0,
}))
const spines2 = Array.from({ length: 12 }, (_, i) => ({
  x: 2 + i * 12.6,
  w: 9 + ((i * 5) % 5),
  h: 56 + ((i * 37) % 34),
  c: spineColors[(i * 3 + 2) % spineColors.length],
  tilt: i === 4 ? 8 : 0,
}))
const candles = [
  [18, 9, 1],
  [31, 6, 0.8],
  [46, 14, 0.9],
  [58, 5, 0.7],
  [69, 12, 1],
  [83, 7, 0.85],
  [94, 15, 0.75],
  [38, 30, 0.6],
  [77, 28, 0.65],
  [52, 36, 0.55],
  [90, 40, 0.6],
  [24, 44, 0.5],
].map(([x, y, s], i) => ({ x, y, s, d: -i * 1.7 }))
const flyers = [
  { path: 'c', color: '#6e1f23', dur: 30, delay: -9, size: 0.75 },
  { path: 'e', color: '#1f3b33', dur: 36, delay: -2, size: 0.6 },
]
</script>

<template>
  <div
    class="tower-scene"
    :class="{ contained }"
    aria-hidden="true"
  >
    <svg
      class="wall"
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
      focusable="false"
    >
      <defs>
        <radialGradient
          id="ts-air"
          cx=".22"
          cy=".34"
          r=".9"
        >
          <stop stop-color="#2e3468" />
          <stop
            offset=".55"
            stop-color="#151a3a"
          />
          <stop
            offset="1"
            stop-color="#0a0d22"
          />
        </radialGradient>
        <pattern
          id="ts-stone"
          width="112"
          height="52"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0h112M0 26h112M38 0v26M92 26v26"
            stroke="#070917"
            stroke-opacity=".55"
            stroke-width="2"
            fill="none"
          />
          <path
            d="M0 28h112"
            stroke="#8f8ac0"
            stroke-opacity=".07"
          />
        </pattern>
        <pattern
          id="ts-shelf"
          width="152"
          height="208"
          patternUnits="userSpaceOnUse"
        >
          <rect
            width="152"
            height="208"
            fill="#140d0b"
          />
          <g transform="translate(0 104)">
            <rect
              v-for="(s, i) in spines2"
              :key="i"
              :x="s.x"
              :y="94 - s.h"
              :width="s.w"
              :height="s.h"
              :fill="s.c"
              :transform="
                s.tilt
                  ? `rotate(${s.tilt} ${s.x} 94)`
                  : undefined
              "
              stroke="#000"
              stroke-opacity=".45"
            />
            <path
              d="M0 94h152v10H0z"
              fill="#5b3d24"
            />
            <path
              d="M0 95h152"
              stroke="#a37a45"
              stroke-opacity=".7"
            />
          </g>
          <rect
            v-for="(s, i) in spines"
            :key="i"
            :x="s.x"
            :y="94 - s.h"
            :width="s.w"
            :height="s.h"
            :fill="s.c"
            :transform="
              s.tilt ? `rotate(${s.tilt} ${s.x} 94)` : undefined
            "
            stroke="#000"
            stroke-opacity=".45"
          />
          <path
            d="M0 94h152v10H0z"
            fill="#5b3d24"
          />
          <path
            d="M0 95h152"
            stroke="#a37a45"
            stroke-opacity=".7"
          />
        </pattern>
        <pattern
          id="ts-rail"
          width="40"
          height="60"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M20 6v48M12 30h16"
            stroke="#3b3355"
            stroke-width="4"
          />
          <circle
            cx="20"
            cy="30"
            r="5"
            fill="none"
            stroke="#3b3355"
            stroke-width="3"
          />
        </pattern>
      </defs>
      <rect
        width="1600"
        height="1000"
        fill="url(#ts-air)"
      />
      <rect
        width="1600"
        height="1000"
        fill="url(#ts-stone)"
      />
      <g opacity=".7">
        <path
          d="M640 1000V250Q640 120 800 92 960 120 960 250V1000Z"
          fill="url(#ts-shelf)"
          stroke="#3b2a1d"
          stroke-width="14"
        />
        <path
          d="M1040 1000V230Q1040 96 1220 66 1400 96 1400 230V1000Z"
          fill="url(#ts-shelf)"
          stroke="#3b2a1d"
          stroke-width="14"
        />
        <path
          d="M1480 1000V250Q1480 130 1600 104V1000Z"
          fill="url(#ts-shelf)"
          stroke="#3b2a1d"
          stroke-width="14"
        />
        <path
          d="M0 1000V180Q60 140 70 120V1000Z"
          fill="url(#ts-shelf)"
          stroke="#3b2a1d"
          stroke-width="10"
        />
      </g>
      <g
        fill="#1b1730"
        stroke="#3b3355"
        stroke-width="3"
      >
        <path
          d="M980 0h40v1000h-40zM1420 0h40v1000h-40zM600 0h26v1000h-26z"
        />
      </g>
      <path
        d="M560 890Q1080 940 1600 870v60q-520 70-1040 20Z"
        fill="url(#ts-rail)"
      />
      <path
        d="M560 890Q1080 940 1600 870M560 950Q1080 1010 1600 930"
        stroke="#4b4168"
        stroke-width="7"
        fill="none"
      />
      <path
        d="M0 72h1600"
        stroke="#1b1424"
        stroke-width="26"
      />
      <path
        d="M0 86h1600"
        stroke="#6b4a2c"
        stroke-width="3"
      />
    </svg>

    <div class="candles">
      <span
        v-for="(c, i) in candles"
        :key="i"
        class="candle"
        :style="{
          'left': `${c.x}%`,
          'top': `${c.y}%`,
          '--s': c.s,
          'animationDelay': `${c.d}s`,
        }"
      ><i /></span>
    </div>

    <div class="window-slot">
      <CastleWindow />
    </div>

    <div class="veil" />
    <div class="flyers">
      <span
        v-for="(f, i) in flyers"
        :key="i"
        class="flyer"
        :class="`path-${f.path}`"
        :style="{
          'animationDuration': `${f.dur}s`,
          'animationDelay': `${f.delay}s`,
          '--size': f.size,
        }"
      >
        <svg viewBox="0 0 60 44">
          <g class="leaf left">
            <path
              d="M30 22 4 12 6 36 30 40Z"
              :fill="f.color"
              stroke="#d9a845"
              stroke-opacity=".6"
            />
            <path
              d="M30 23 9 15 10 33 30 37Z"
              fill="#efe2c0"
            />
          </g>
          <g class="leaf right">
            <path
              d="M30 22 56 12 54 36 30 40Z"
              :fill="f.color"
              stroke="#d9a845"
              stroke-opacity=".6"
            />
            <path
              d="M30 23 51 15 50 33 30 37Z"
              fill="#e6d6b0"
            />
          </g>
        </svg>
      </span>
    </div>
    <div class="depth" />
  </div>
</template>

<style scoped>
.tower-scene {
    position: fixed;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    background: #0a0d22;
    pointer-events: none;
}
.tower-scene.contained {
    position: absolute;
}
.wall {
    position: absolute;
    inset: -4% 0 -12%;
    width: 100%;
    height: 116%;
}
.candles {
    position: absolute;
    inset: 0;
}
.candle {
    position: absolute;
    width: calc(9px * var(--s));
    height: calc(46px * var(--s));
    border-radius: 2px 2px 1px 1px;
    background: linear-gradient(90deg, #d8c79f, #fff3d4 40%, #c9b689);
    box-shadow: 0 0 0 1px #0002;
    animation: bob 6s ease-in-out infinite alternate;
}
.candle::before {
    content: "";
    position: absolute;
    left: 50%;
    top: calc(-150px * var(--s));
    width: calc(300px * var(--s));
    aspect-ratio: 1;
    translate: -50% 0;
    border-radius: 50%;
    background: radial-gradient(#ffc96b40, #ffc96b0d 45%, transparent 70%);
}
.candle i {
    position: absolute;
    left: 50%;
    bottom: 100%;
    width: calc(8px * var(--s));
    height: calc(15px * var(--s));
    translate: -50% 0;
    border-radius: 50% 50% 45% 45% / 65% 65% 35% 35%;
    background: radial-gradient(
        circle at 50% 70%,
        #fffbe6,
        #ffd77e 45%,
        #ff9b3d 80%
    );
    transform-origin: 50% 100%;
    animation: flame 0.9s ease-in-out infinite alternate;
}
.window-slot {
    position: absolute;
    left: clamp(18px, 5.5vw, 104px);
    top: clamp(96px, 14vh, 150px);
    width: clamp(220px, 25vw, 440px);
}
.flyers {
    position: absolute;
    inset: 0;
}
.window-slot::after {
    content: "";
    position: absolute;
    left: -20%;
    right: -40%;
    top: 95%;
    height: 55%;
    background: radial-gradient(
        ellipse 60% 70% at 40% 0,
        #a9bcff2e,
        transparent 70%
    );
}
.flyer {
    position: absolute;
    left: 0;
    top: 0;
    width: calc(88px * var(--size));
    animation: fly-c linear infinite;
    filter: drop-shadow(0 14px 12px #0009);
}
.flyer svg {
    display: block;
    width: 100%;
    overflow: visible;
}
.leaf {
    transform-origin: 30px 30px;
    animation: wing 0.5s ease-in-out infinite alternate;
}
.leaf.right {
    animation-delay: -0.5s;
}
.path-c {
    animation-name: fly-c;
}
.path-e {
    animation-name: fly-e;
}
.veil {
    position: absolute;
    inset: 0;
    background: radial-gradient(
        48% 50% at 64% 44%,
        #070a1cd9,
        #070a1c80 55%,
        transparent 80%
    );
}
.depth {
    position: absolute;
    inset: 0;
    background: linear-gradient(#05071400, #050714 85%);
    opacity: 0;
}
@keyframes bob {
    from {
        transform: translateY(-6px) rotate(-1deg);
    }
    to {
        transform: translateY(8px) rotate(1deg);
    }
}
@keyframes flame {
    from {
        transform: scale(1, 1) skewX(-3deg);
        opacity: 0.9;
    }
    to {
        transform: scale(0.88, 1.12) skewX(4deg);
        opacity: 1;
    }
}
@keyframes wing {
    from {
        transform: scaleX(1);
    }
    to {
        transform: scaleX(0.3);
    }
}
@keyframes fly-c {
    0%,
    100% {
        transform: translate(3vw, 22vh) rotate(-8deg);
    }
    25% {
        transform: translate(22vw, 10vh) rotate(6deg);
    }
    50% {
        transform: translate(27vw, 46vh) rotate(-4deg);
    }
    75% {
        transform: translate(4vw, 62vh) rotate(8deg);
    }
}
@keyframes fly-e {
    0%,
    100% {
        transform: translate(26vw, 12vh) rotate(4deg);
    }
    33% {
        transform: translate(2vw, 34vh) rotate(-8deg);
    }
    66% {
        transform: translate(20vw, 70vh) rotate(6deg);
    }
}
@media (prefers-reduced-motion: reduce) {
    .flyers {
        display: none;
    }
}
/* Keep parallax on the compositor to avoid making the sticky search bar judder. */
@supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
        .wall,
        .candles,
        .window-slot,
        .depth {
            animation-timing-function: linear;
            animation-fill-mode: both;
            animation-timeline: scroll(root);
        }
        .wall {
            animation-name: drift-wall;
            animation-range: 0 5000px;
        }
        .candles {
            animation-name: drift-candles;
            animation-range: 0 378vh;
        }
        .window-slot {
            animation-name: drift-window;
            animation-range: 0 280vh;
        }
        .depth {
            animation-name: deepen;
            animation-range: 0 2520px;
        }
    }
}
/* The wall extends 12% below the scene. Its travel stays within that overlap at any height. */
@keyframes drift-wall {
    to {
        transform: translate3d(0, -8%, 0);
    }
}
@keyframes drift-candles {
    to {
        transform: translate3d(0, -34vh, 0);
    }
}
@keyframes drift-window {
    to {
        transform: translate3d(0, -7vh, 0);
    }
}
@keyframes deepen {
    to {
        opacity: 0.48;
    }
}
@media (max-width: 1023px) {
    .window-slot {
        width: clamp(170px, 34vw, 300px);
    }
}
@media (max-width: 639px) {
    .veil {
        background:
            linear-gradient(90deg, transparent 38%, #070a1cd9 60%) 0 0/100% 60vh
                no-repeat,
            linear-gradient(transparent 40%, #070a1cb3 70%);
    }
    .window-slot {
        left: 16px;
        top: 112px;
        width: 40vw;
    }
    .candle:nth-child(1),
    .candle:nth-child(n + 3):nth-child(-n + 5),
    .candle:nth-child(n + 8) {
        display: none;
    }
}
</style>
