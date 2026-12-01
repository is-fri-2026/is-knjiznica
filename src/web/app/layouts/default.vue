<script setup lang="ts">
const { loggedIn } = useUserSession()
</script>

<template>
  <div class="library-shell">
    <a
      href="#main"
      class="skip"
    >Preskoči na vsebino</a>
    <AppMasthead />
    <LibraryTools v-if="loggedIn" />
    <main
      id="main"
      tabindex="-1"
      class="page-width inner-page"
    >
      <slot />
    </main>
    <ToTop />
    <footer class="footer page-width">
      <span>Shelfie</span>
      <NuxtLink to="/docs">API dokumentacija</NuxtLink>
    </footer>
  </div>
</template>

<style scoped>
.library-shell { display:flex; flex-direction:column; min-height:var(--screen); background:radial-gradient(ellipse at 50% 0%,#232b55 0%,#121833 55%,#0b0f24 100%); }
.skip { position:fixed; z-index:100; top:4px; left:4px; padding:10px; background:#f7d99d; color:#121833; transform:translateY(-160%); }
.skip:focus { transform:none; }
main { flex:1; outline:none; }
.footer { display:flex; justify-content:space-between; align-items:center; gap:16px; padding:21px clamp(16px,4.2vw,72px); border-top:1px solid #2c3157; color:#a9a3c0; font-size:12px; }
.footer span { font:700 18px var(--font-crest); color:#e6c27a; }
</style>
