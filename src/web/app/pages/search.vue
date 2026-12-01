<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Iskanje · Shelfie' })
</script>

<template>
  <div class="page narrow">
    <PageHead
      title="Iskanje po opisu ali sliki"
      lead="Ta način iskanja je v pripravi. Knjigo lahko v katalogu že poiščeš po naslovu, avtorju, ISBN ali žanru."
    />
    <UButton
      to="/"
      icon="i-lucide-search"
    >
      Poišči knjigo v katalogu
    </UButton>
  </div>
</template>
