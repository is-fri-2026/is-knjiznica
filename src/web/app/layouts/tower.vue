<script setup lang="ts">
useHead({ htmlAttrs: { class: 'tower-page' } })
</script>

<template>
  <div class="tower-shell">
    <a
      href="#main"
      class="skip"
    >Preskoči na vsebino</a>
    <TowerScene />
    <AppMasthead overlay />
    <main
      id="main"
      tabindex="-1"
    >
      <slot />
    </main>
    <ToTop />
  </div>
</template>

<style scoped>
:global(html.tower-page) { overscroll-behavior-y:none; }
.tower-shell { display:flow-root; position:relative; isolation:isolate; min-height:var(--screen); background:#0a0d22; }
main { position:relative; z-index:1; outline:none; }
.skip { position:fixed; z-index:100; top:4px; left:4px; padding:10px; background:#f7d99d; color:#121833; transform:translateY(-160%); }
.skip:focus { transform:none; }
</style>
