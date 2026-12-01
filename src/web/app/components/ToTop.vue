<script setup lang="ts">
const { y } = useWindowScroll()
const reduced = usePreferredReducedMotion()

function toTop() {
  window.scrollTo({
    top: 0,
    behavior: reduced.value === 'reduce' ? 'auto' : 'smooth',
  })
  // Keyboard and screen-reader users land at the start of the content, without a second jump.
  document.getElementById('main')?.focus({ preventScroll: true })
}
</script>

<template>
  <Transition name="rise">
    <button
      v-if="y > 900"
      type="button"
      class="to-top"
      aria-label="Nazaj na vrh"
      @click="toTop"
    >
      <UIcon name="i-lucide-arrow-up" />
    </button>
  </Transition>
</template>

<style scoped>
.to-top {
    position: fixed;
    right: clamp(16px, 3vw, 40px);
    bottom: calc(clamp(16px, 3vw, 40px) + var(--dock-h));
    z-index: 15;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 30%, #86272c, #5e1a1e);
    color: #ffe6ae;
    font-size: 20px;
    box-shadow:
        inset 0 0 0 2px #d9a845,
        0 8px 20px #000b;
}
.to-top:hover {
    background: radial-gradient(circle at 40% 30%, #9a2e33, #6e1f23);
}
.rise-enter-active,
.rise-leave-active {
    transition:
        opacity 0.3s,
        transform 0.4s var(--ease-out-expo);
}
.rise-enter-from,
.rise-leave-to {
    opacity: 0;
    transform: translateY(16px);
}
@media (max-width: 760px) {
    .to-top {
        bottom: calc(12px + var(--dock-h));
    }
}
</style>
