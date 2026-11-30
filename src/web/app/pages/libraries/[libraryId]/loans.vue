<script setup lang="ts">
/** "My loans" in one library is now the shared list, narrowed to this library. */
definePageMeta({ middleware: 'auth' })
const route = useRoute()
await navigateTo({ path: '/loans', query: { library: String(route.params.libraryId) } }, { replace: true })
</script>

<template>
  <div />
</template>
