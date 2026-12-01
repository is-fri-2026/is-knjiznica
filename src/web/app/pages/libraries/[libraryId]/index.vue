<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const route = useRoute()
await navigateTo({ path: '/', query: { library: String(route.params.libraryId) } }, { replace: true })
</script>

<template>
  <div />
</template>
