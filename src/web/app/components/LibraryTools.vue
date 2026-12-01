<script setup lang="ts">
const route = useRoute()
const { data: me } = useMe()
const selected = computed(() =>
  Number(
    route.params.libraryId
    || (route.path === '/' ? route.query.library : 0),
  ),
)
const library = computed(() =>
  me.value?.libraries.find(l => l.id === selected.value),
)
</script>

<template>
  <div
    v-if="library"
    class="context-bar"
  >
    <NuxtLink
      to="/libraries"
      class="min-w-0 truncate text-sm font-medium text-ink-200"
    ><UIcon
       name="i-lucide-landmark"
       class="me-1 align-middle text-brass-300"
     />
      {{ library.name }}</NuxtLink>
    <LibraryMenu
      :library-id="library.id"
      :name="library.name"
      :membership="library.myMembership"
    />
  </div>
</template>

<style scoped>
.context-bar {
    display: flex;
    width: 100%;
    margin: 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px clamp(16px, 3.4vw, 56px);
    max-width: 1480px;
    border-bottom: 1px solid #2c3157;
}
.context-bar.library-menu {
    margin: 16px 0 0;
    padding: 8px 8px 8px 16px;
    max-width: 880px;
    border: 1px solid #8a6a3c;
    border-radius: 8px;
    background: #170e0ae6;
}
</style>
