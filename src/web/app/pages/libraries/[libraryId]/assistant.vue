<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Asistent · Shelfie' })
</script>

<template>
  <ComingSoon
    story="Zgodbi 10 in 11 · final"
    title="Povej s svojimi besedami, kaj iščeš."
    lead="»Nekaj o grafih za začetnike«: asistent poišče ustrezne knjige v katalogu in pove, zakaj. Če želiš, pripravi načrt (rezervacija, podaljšanja) in ga izvede šele, ko ga potrdiš."
    :steps="[
      'Opišeš, kaj potrebuješ, v slovenščini ali angleščini.',
      'Asistent preišče katalog in predlaga knjige z razlago.',
      'Pokaže načrt: katero knjigo bo rezerviral in katere izposoje podaljšal.',
      'Nič se ne zgodi, dokler ne potrdiš. Pravila knjižnice veljajo kot vedno.',
    ]"
  />
</template>
