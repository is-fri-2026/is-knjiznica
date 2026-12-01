<script setup lang="ts">
import type { BookSummaryDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'
import { DEFAULT_PAGE_SIZE } from '#shared/utils/pagination'

definePageMeta({ layout: 'tower' })
useHead({ title: 'Katalog · Shelfie' })

const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()
const { loggedIn } = useUserSession()
const { data: me } = useMe()

const search = computed(() => typeof route.query.q === 'string' ? route.query.q : '')
const genre = computed(() => typeof route.query.genre === 'string' ? route.query.genre : '')
const library = computed(() => Number(route.query.library) || 0)
const available = computed(() => route.query.available === 'true')
const draft = ref(search.value)
watch(search, value => draft.value = value)

function change(fields: Record<string, string | undefined>) {
  return router.replace({ query: { ...route.query, q: draft.value.trim() || undefined, ...fields } })
}
watch(draft, (value, _, onCleanup) => {
  if (value.trim() === search.value) return
  const timer = setTimeout(() => change({}), 300)
  onCleanup(() => clearTimeout(timer))
})
function reset() {
  draft.value = ''
  return router.replace({ path: '/' })
}

const filters = computed(() => ({
  q: search.value || undefined,
  genre: genre.value || undefined,
  library: library.value || undefined,
  available: available.value ? 'true' : undefined,
  sort: search.value ? 'relevance' : 'title',
}))
const key = computed(() => JSON.stringify(filters.value))
const { data: libraries } = useApi<{ id: number, name: string }[]>('/api/catalog-libraries', { key: 'catalog-libraries' })
const { data: genres } = useApi<{ genre: string, count: number }[]>('/api/genres', { query: computed(() => ({ library: library.value || undefined })) })
const { data: first, status, error, refresh } = useApi<Page<BookSummaryDto>>('/api/books', {
  query: computed(() => ({ ...filters.value, page: 1, pageSize: DEFAULT_PAGE_SIZE })),
})

const more = ref<BookSummaryDto[]>([])
const pagesLoaded = ref(1)
const loading = ref(false)
const moreError = ref(false)
watch(key, () => {
  more.value = []
  pagesLoaded.value = 1
  moreError.value = false
})
const books = computed(() => [...(first.value?.items ?? []), ...more.value])
const total = computed(() => first.value?.total ?? 0)
const hasMore = computed(() => books.value.length < total.value)

async function loadMore() {
  if (status.value !== 'success' || loading.value || !hasMore.value || moreError.value) return
  loading.value = true
  const forKey = key.value
  try {
    const page = await $api<Page<BookSummaryDto>>('/api/books', { query: { ...filters.value, page: pagesLoaded.value + 1, pageSize: DEFAULT_PAGE_SIZE } })
    if (forKey === key.value) {
      more.value.push(...page.items)
      pagesLoaded.value++
    }
  }
  catch {
    if (forKey === key.value) moreError.value = true
  }
  finally {
    loading.value = false
  }
}
function retry() {
  moreError.value = false
  return loadMore()
}

const scroller = ref<Window | null>(null)
onMounted(() => scroller.value = window)
useInfiniteScroll(scroller, loadMore, { distance: 800, canLoadMore: () => status.value === 'success' && hasMore.value && !moreError.value })

const sentinel = ref<HTMLElement>()
const stuck = ref(false)
useIntersectionObserver(sentinel, ([entry]) => stuck.value = !entry?.isIntersecting, { rootMargin: '-12px 0px 0px 0px' })

const pickup = computed(() => me.value?.libraries.reduce((n, l) => n + l.myReadyReservations, 0) ?? 0)
const late = computed(() => me.value?.libraries.reduce((n, l) => n + l.myOverdueLoans, 0) ?? 0)
const selectedLibrary = computed(() => libraries.value?.find(l => l.id === library.value))
const heading = computed(() => search.value ? `Zadetki za »${search.value}«` : selectedLibrary.value?.name ?? 'Vse knjige')
const emptyLibrary = computed(() => selectedLibrary.value && !search.value && !genre.value && !available.value)
</script>

<template>
  <div class="catalog">
    <section
      class="intro"
      aria-labelledby="catalog-title"
    >
      <h1 id="catalog-title">
        Katalog
      </h1>
      <p class="lead">
        Knjige vseh knjižnic na enem mestu. Poišči naslov in poglej, ali je izvod na polici.
      </p>
      <p
        v-if="loggedIn && (pickup || late)"
        class="notice"
      >
        <UIcon name="i-lucide-bookmark-check" />
        <span>{{ [pickup && `Čaka te za prevzem: ${pickup}`, late && `Zamujene izposoje: ${late}`].filter(Boolean).join(' · ') }}</span>
        <NuxtLink to="/loans">Moje izposoje</NuxtLink>
      </p>
    </section>

    <div
      ref="sentinel"
      class="sentinel"
      aria-hidden="true"
    />
    <div class="search-dock">
      <CatalogSearch
        v-model="draft"
        :library="library"
        :genre="genre"
        :available="available"
        :libraries="libraries ?? []"
        :genres="genres ?? []"
        :total="first?.total"
        :stuck="stuck"
        @change="change"
        @submit="change({})"
        @reset="reset"
      />
    </div>
    <LibraryTools
      v-if="loggedIn && library"
      class="library-menu"
    />

    <section
      class="results"
      aria-labelledby="results-title"
      :aria-busy="status === 'pending' || loading"
    >
      <h2
        id="results-title"
        class="results-title"
      >
        {{ heading }}
      </h2>
      <div
        v-if="error"
        class="note"
      >
        <h3>Katalog se ni naložil</h3>
        <p>Preveri povezavo in poskusi znova.</p>
        <UButton
          class="mt-4"
          @click="refresh()"
        >
          Poskusi znova
        </UButton>
      </div>
      <template v-else-if="books.length">
        <BookShelf
          :books="books"
          :show-library="!library && (libraries?.length ?? 0) > 1"
        />
        <p
          class="more"
          aria-live="polite"
        >
          <template v-if="loading">
            Nalagam še knjige …
          </template>
          <template v-else-if="moreError">
            Naslednjih knjig ni bilo mogoče naložiti.
            <button
              type="button"
              class="link"
              @click="retry"
            >
              Poskusi znova
            </button>
          </template>
          <template v-else-if="!hasMore">
            To so vse knjige ({{ total }}).
          </template>
          <button
            v-else
            type="button"
            class="load"
            @click="loadMore"
          >
            Naloži več knjig
          </button>
        </p>
      </template>
      <p
        v-else-if="status === 'pending'"
        class="more"
      >
        Nalagam knjige …
      </p>
      <div
        v-else
        class="note"
      >
        <h3>{{ emptyLibrary ? 'Knjižnica še nima knjig' : 'Ni zadetkov' }}</h3>
        <p v-if="!emptyLibrary">
          Poskusi z delom naslova, priimkom avtorja ali drugim žanrom.
        </p>
        <UButton
          class="mt-4"
          @click="reset"
        >
          Prikaži vse knjige
        </UButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.catalog { --col:min(calc(5.5vw + 25vw + 3vw),600px); padding:0 clamp(16px,3.4vw,56px) 96px calc(var(--col) + 24px); }
.intro { max-width:720px; padding:136px 0 32px; }
h1 { font:700 clamp(44px,5vw,80px)/1 var(--font-crest); letter-spacing:.01em; color:#fbe7b8; text-shadow:0 4px 30px #000c; }
.lead { max-width:46ch; margin-top:16px; font:italic clamp(18px,1.4vw,21px)/1.45 var(--font-display); color:#e2d1ae; text-shadow:0 1px 10px #000; }
.notice { display:inline-flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:24px; padding:10px 14px; border-radius:8px; background:#2a1a0ee6; border:1px solid #8a6a3c; color:#f8d48a; font-size:14px; }
.notice a { color:#ffe6ae; text-decoration:underline; text-underline-offset:4px; }
.sentinel { height:1px; }
.search-dock { position:sticky; top:12px; z-index:10; max-width:880px; }
.results { margin-top:48px; max-width:1180px; }
.results-title { margin:0 0 24px; font:700 22px var(--font-crest); letter-spacing:.02em; color:#f6d488; text-shadow:0 1px 10px #000; }
.more { padding:32px 0 8px; text-align:center; font:16px var(--font-display); color:#cdbb97; text-shadow:0 1px 8px #000; }
.load { padding:10px 20px; border-radius:6px; border:1px solid #8a6a3c; background:#24170f; color:#ffd98a; font:700 14px var(--font-crest); letter-spacing:.04em; text-shadow:none; }
.load:hover { border-color:#d9a845; color:#fff0c4; }
.link { color:#ffd98a; text-decoration:underline; text-underline-offset:4px; }
.note { max-width:560px; padding:24px 28px; border-radius:10px; background:#170e0af0; border:1px solid #8a6a3c; color:#d8c7a5; }
.note h3 { font:700 20px var(--font-crest); color:#f6d488; margin-bottom:8px; }
@media (max-width:1023px) {
  .catalog { --col:calc(34vw + 5.5vw); }
  .results { margin-left:calc(-1 * var(--col)); }
}
@media (max-width:639px) {
  .catalog { padding:0 16px 32px; }
  .intro { display:flex; flex-direction:column; justify-content:center; min-height:calc(40vw * 1.667); margin:104px 0 24px; padding:0 0 0 calc(40vw + 14px); }
  h1 { font-size:clamp(26px,7.4vw,36px); }
  .lead { font-size:15px; margin-top:10px; }
  .notice { margin-top:14px; font-size:13px; }
  .search-dock { top:8px; margin:0 -8px; }
  .results { margin:32px 0 0; }
  .results-title { font-size:18px; margin-bottom:20px; }
}
</style>
