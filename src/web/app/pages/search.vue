<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'AI iskanje · Shelfie' })

/** How a member will describe the book; shown as a preview of the final feature. */
const inputs = [
  { icon: 'i-lucide-text-cursor-input', label: 'Opiši', hint: '»nekaj o grafih za začetnike«' },
  { icon: 'i-lucide-image', label: 'Prilepi sliko', hint: 'naslovnica ali posnetek zaslona' },
  { icon: 'i-lucide-camera', label: 'Kamera', hint: 'knjiga v roki ali na polici' },
]
</script>

<template>
  <ComingSoon
    story="Zgodbe 9, 10 in 11 · končna različica"
    title="Najdi točno to knjigo, kakorkoli jo opišeš."
    lead="Napiši, kaj iščeš, prilepi sliko naslovnice ali knjigo poslikaj s telefonom. AI iskanje poišče ustrezne knjige v vseh tvojih knjižnicah, pove, zakaj se ujemajo, in koliko izvodov je na polici."
    :steps="[
      'Opišeš knjigo s svojimi besedami, prilepiš sliko ali odpreš kamero.',
      'Model iz opisa ali slike izlušči naslov, avtorja, temo in jezik; strežnik izhod preveri po shemi.',
      'Iskanje teče po našem katalogu: vsak zadetek ima kratko razlago in razpoložljivost.',
      'Rezervacijo ali podaljšanje predlaga kot načrt in ga izvede šele, ko ga potrdiš.',
    ]"
  >
    <div
      class="mt-8 rounded-2xl border-2 border-ink-800 bg-ink-900 p-4 sm:p-5"
      aria-hidden="true"
    >
      <div class="flex items-center gap-3 rounded-xl border-2 border-ink-700 bg-ink-950 px-4 py-3 text-ink-400">
        <UIcon
          name="i-lucide-sparkles"
          class="size-5 shrink-0 text-sakura-400"
        />
        <span class="truncate">Opiši knjigo, prilepi sliko ali jo poslikaj …</span>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div
          v-for="i in inputs"
          :key="i.label"
          class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
        >
          <UIcon
            :name="i.icon"
            class="size-[18px] shrink-0 text-ink-200"
          />
          <span class="min-w-0">
            <span class="block font-bold text-ink-100">{{ i.label }}</span>
            <span class="block truncate text-xs text-ink-400">{{ i.hint }}</span>
          </span>
        </div>
      </div>
    </div>
  </ComingSoon>
</template>
