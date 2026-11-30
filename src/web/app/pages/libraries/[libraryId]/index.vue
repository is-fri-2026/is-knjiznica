<script setup lang="ts">
/** A library's own wall is now the shared catalogue, narrowed to this library. */
definePageMeta({ middleware: 'auth' })
const route = useRoute()
await navigateTo({ path: '/catalog', query: { library: String(route.params.libraryId) } }, { replace: true })
</script>

<template>
  <div />
</template>
