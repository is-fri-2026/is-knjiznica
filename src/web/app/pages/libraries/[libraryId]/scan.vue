<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Skeniraj ISBN · Shelfie' })
</script>

<template>
  <ComingSoon
    story="Zgodba 9 · final"
    title="Pred polico: usmeri kamero na črtno kodo."
    lead="S telefonom skeniraš ISBN na hrbtu knjige in takoj vidiš, ali je izvod prost, kdo čaka in kdaj bo vrnjen. Rezerviraš z enim dotikom."
    :steps="[
      'Odpri Shelfie na telefonu (namestiš ga lahko na začetni zaslon).',
      'Dovoli kamero in usmeri jo na črtno kodo ISBN.',
      'Odpre se stran knjige z razpoložljivostjo in gumbom za rezervacijo. Brez kamere ISBN vpišeš ročno.',
    ]"
  />
</template>
