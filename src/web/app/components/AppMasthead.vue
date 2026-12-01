<script setup lang="ts">
defineProps<{ overlay?: boolean }>()
const route = useRoute()
const { user, loggedIn, clear } = useUserSession()
const { data: me } = useMe()
const links = computed(() => [
  { to: '/', label: 'Katalog', icon: 'i-lucide-library-big' },
  { to: '/libraries', label: 'Knjižnice', icon: 'i-lucide-landmark' },
  ...(loggedIn.value
    ? [
        {
          to: '/loans',
          label: 'Moje izposoje',
          short: 'Izposoje',
          icon: 'i-lucide-book-marked',
        },
      ]
    : []),
])
const attention = computed(() =>
  (me.value?.libraries ?? []).reduce(
    (n, l) => n + l.myOverdueLoans + l.myReadyReservations,
    0,
  ),
)
const requests = computed(
  () =>
    (me.value?.libraries ?? []).reduce((n, l) => n + l.pendingRequests, 0)
    + (me.value?.pendingLibraryRequests ?? 0),
)
const initials = computed(() =>
  (user.value?.name || '?')
    .split(/\s+/)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
)
const accountItems = computed(() => [
  [{ label: user.value?.name || 'Moj račun', type: 'label' as const }],
  [
    {
      label: 'Moje knjižnice',
      to: '/libraries?view=mine',
      icon: 'i-lucide-landmark',
    },
    { label: 'Moje izposoje', to: '/loans', icon: 'i-lucide-book-marked' },
  ],
  [{ label: 'Odjava', icon: 'i-lucide-log-out', onSelect: logout }],
])
const enterTo = computed(() =>
  route.path === '/login'
    ? '/register'
    : route.path === '/register'
      ? '/login'
      : { path: '/login', query: { redirect: route.fullPath } },
)

function current(to: string) {
  if (to === '/') return route.path === '/'
  if (to === '/libraries')
    return (
      route.path.startsWith('/libraries')
      && !route.path.includes('/books/')
    )
  return route.path.startsWith(to)
}
function badge(to: string) {
  if (to === '/loans') return attention.value
  if (to === '/libraries') return requests.value
  return 0
}
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  clearNuxtData()
  await navigateTo('/')
}
</script>

<template>
  <header
    class="masthead"
    :class="{ overlay }"
  >
    <NuxtLink
      to="/"
      class="banner"
      aria-label="Shelfie, katalog"
    >
      <span class="crest">Shelfie</span>
    </NuxtLink>
    <nav
      class="signs"
      aria-label="Glavna navigacija"
    >
      <NuxtLink
        v-for="l in links"
        :key="l.to"
        :to="l.to"
        class="sign"
        :aria-current="current(l.to) ? 'page' : undefined"
      >
        {{ l.label }}
        <span
          v-if="badge(l.to)"
          class="seal"
        >{{ badge(l.to) }}</span>
      </NuxtLink>
      <UDropdownMenu
        v-if="loggedIn"
        :modal="false"
        :items="accountItems"
        :content="{ align: 'end' }"
      >
        <button
          type="button"
          class="ring"
          :aria-label="`Račun: ${user?.name || 'moj račun'}`"
        >
          {{ initials }}
        </button>
      </UDropdownMenu>
      <NuxtLink
        v-else
        :to="enterTo"
        class="enter"
      >
        {{ route.path === "/login" ? "Nov račun" : "Prijava" }}
      </NuxtLink>
    </nav>
  </header>

  <nav
    class="dock"
    aria-label="Glavna navigacija"
  >
    <NuxtLink
      v-for="l in links"
      :key="l.to"
      :to="l.to"
      class="dock-item"
      :aria-current="current(l.to) ? 'page' : undefined"
    >
      <span class="dock-icon">
        <UIcon :name="l.icon" />
        <span
          v-if="badge(l.to)"
          class="seal"
        >{{ badge(l.to) }}</span>
      </span>
      {{ l.short ?? l.label }}
    </NuxtLink>
    <UDropdownMenu
      v-if="loggedIn"
      :modal="false"
      :items="accountItems"
      :content="{ align: 'end', side: 'top' }"
    >
      <button
        type="button"
        class="dock-item"
      >
        <span class="dock-icon"><UIcon name="i-lucide-circle-user-round" /></span>
        Račun
      </button>
    </UDropdownMenu>
    <NuxtLink
      v-else
      :to="enterTo"
      class="dock-item"
      :aria-current="
        route.path === '/login' || route.path === '/register'
          ? 'page'
          : undefined
      "
    >
      <span class="dock-icon"><UIcon name="i-lucide-log-in" /></span>
      {{ route.path === "/login" ? "Nov račun" : "Prijava" }}
    </NuxtLink>
  </nav>
</template>

<style scoped>
.masthead {
    position: relative;
    z-index: 20;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    min-height: 72px;
    padding: 0 clamp(16px, 3.4vw, 56px);
}
.masthead:not(.overlay) {
    background: linear-gradient(#0b0f24, #121833);
    border-bottom: 1px solid #2c3157;
    box-shadow: 0 1px 0 #d9a84522;
}
.masthead.overlay {
    position: absolute;
    inset: 0 0 auto;
}
.banner {
    position: relative;
    display: flex;
    align-items: center;
    padding: 18px 24px 32px;
    margin-bottom: -26px;
    background: linear-gradient(#7d2329, #5c181c);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 16px), 0 100%);
    filter: drop-shadow(0 10px 12px #0009);
    color: #f6d488;
}
.banner::before {
    content: "";
    position: absolute;
    inset: 5px 5px 12px;
    border: 1px solid #d9a84588;
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 14px), 0 100%);
}
.crest {
    font: 700 clamp(24px, 2.2vw, 32px)/1 var(--font-crest);
    letter-spacing: 0.02em;
}
.banner:focus-visible {
    outline-offset: -6px;
}
.signs {
    display: flex;
    align-items: center;
    gap: clamp(16px, 2.4vw, 36px);
    min-height: 72px;
}
.sign {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
    font: 17px var(--font-display);
    color: #e2d1ae;
    text-shadow: 0 1px 8px #000;
    white-space: nowrap;
}
.sign::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1px;
    background: #d9a845;
    transform: scaleX(0);
    transition: transform 0.3s var(--ease-out-expo);
}
.sign:hover {
    color: #fff0c4;
}
.sign:hover::after,
.sign[aria-current="page"]::after {
    transform: none;
}
.sign[aria-current="page"] {
    color: #ffd98a;
}
.seal {
    display: grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    border-radius: 10px;
    background: #a32e33;
    color: #fff0d0;
    font: 700 11px var(--font-sans);
    box-shadow: 0 1px 3px #0008;
}
.ring {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #121833;
    color: #ffd98a;
    font: 700 13px var(--font-crest);
    box-shadow:
        inset 0 0 0 2px #d9a845,
        0 4px 10px #0009;
}
.ring:hover,
.ring[aria-expanded="true"] {
    color: #fff0c4;
    box-shadow:
        inset 0 0 0 2px #ffd98a,
        0 4px 14px #000b;
}
.enter {
    padding: 8px 18px;
    border-radius: 6px;
    border: 1px solid #d9a845aa;
    background: #0e1226b0;
    color: #ffd98a;
    font: 700 14px var(--font-crest);
    letter-spacing: 0.03em;
}
.enter:hover {
    background: #6e1f23;
    color: #ffe6ae;
    border-color: #ffd98a;
}
.dock {
    display: none;
}
@media (max-width: 760px) {
    .masthead {
        padding: 0 12px;
        min-height: 0;
    }
    .banner {
        padding: 12px 16px 26px;
        margin-bottom: -22px;
    }
    .signs {
        display: none;
    }
    .dock {
        position: fixed;
        z-index: 40;
        inset: auto 0 0;
        display: flex;
        padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
        background: linear-gradient(#24170f, #170e0a);
        border-top: 1px solid #8a6a3c;
        box-shadow: 0 -10px 24px #02030ccc;
    }
    .dock-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        min-height: 52px;
        justify-content: center;
        border-radius: 8px;
        color: #cbb895;
        font-size: 11.5px;
        font-weight: 600;
    }
    .dock-item[aria-current="page"] {
        color: #ffd98a;
        background: #3a2614;
    }
    .dock-icon {
        position: relative;
        font-size: 22px;
        line-height: 1;
    }
    .dock-icon .seal {
        position: absolute;
        top: -6px;
        right: -12px;
        min-width: 17px;
        height: 17px;
        font-size: 10px;
    }
}
</style>
