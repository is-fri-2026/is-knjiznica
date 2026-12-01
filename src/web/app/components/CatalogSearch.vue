<script setup lang="ts">
const draft = defineModel<string>({ required: true })
const props = defineProps<{
  library: number
  genre: string
  available: boolean
  libraries: { id: number, name: string }[]
  genres: { genre: string, count: number }[]
  total?: number
  stuck?: boolean
}>()
const emit = defineEmits<{
  change: [fields: Record<string, string | undefined>]
  submit: []
  reset: []
}>()

const libraryName = computed(
  () => props.libraries.find(l => l.id === props.library)?.name,
)
const libraryItems = computed(() => [
  [
    {
      label: 'Vse knjižnice',
      type: 'checkbox' as const,
      checked: !props.library,
      onSelect: () =>
        emit('change', { library: undefined, genre: undefined }),
    },
  ],
  props.libraries.map(l => ({
    label: l.name,
    type: 'checkbox' as const,
    checked: props.library === l.id,
    onSelect: () =>
      emit('change', { library: String(l.id), genre: undefined }),
  })),
])
const genreItems = computed(() => [
  [
    {
      label: 'Vsi žanri',
      type: 'checkbox' as const,
      checked: !props.genre,
      onSelect: () => emit('change', { genre: undefined }),
    },
  ],
  props.genres.map(g => ({
    label: `${g.genre} (${g.count})`,
    type: 'checkbox' as const,
    checked: props.genre === g.genre,
    onSelect: () => emit('change', { genre: g.genre }),
  })),
])
const filtered = computed(
  () =>
    !!(
      draft.value.trim()
      || props.library
      || props.genre
      || props.available
    ),
)
</script>

<template>
  <form
    class="plate"
    :class="{ stuck }"
    role="search"
    @submit.prevent="emit('submit')"
  >
    <label
      for="catalog-query"
      class="sr-only"
    >Išči po katalogu</label>
    <div class="field">
      <UIcon
        name="i-lucide-search"
        class="lens"
      />
      <input
        id="catalog-query"
        v-model="draft"
        type="search"
        maxlength="200"
        autocomplete="off"
        placeholder="Naslov, avtor ali ISBN"
      >
      <button
        type="submit"
        class="go"
      >
        Išči
      </button>
    </div>
    <div class="filters">
      <UDropdownMenu
        :modal="false"
        :items="libraryItems"
        :content="{ align: 'start' }"
      >
        <button
          type="button"
          class="chip"
          :class="{ on: library }"
        >
          <UIcon name="i-lucide-landmark" /><span class="truncate">{{
            libraryName ?? "Vse knjižnice"
          }}</span><UIcon
            name="i-lucide-chevron-down"
            class="caret"
          />
        </button>
      </UDropdownMenu>
      <UDropdownMenu
        :modal="false"
        :items="genreItems"
        :content="{ align: 'start' }"
      >
        <button
          type="button"
          class="chip"
          :class="{ on: genre }"
        >
          <UIcon name="i-lucide-tag" /><span class="truncate">{{
            genre || "Vsi žanri"
          }}</span><UIcon
            name="i-lucide-chevron-down"
            class="caret"
          />
        </button>
      </UDropdownMenu>
      <button
        type="button"
        class="chip"
        :class="{ on: available }"
        :aria-pressed="available"
        @click="
          emit('change', {
            available: available ? undefined : 'true',
          })
        "
      >
        <span
          class="box"
          aria-hidden="true"
        ><UIcon
          v-if="available"
          name="i-lucide-check"
        /></span>Samo prosti
      </button>
      <span
        class="tally"
        aria-live="polite"
      >
        <template v-if="total !== undefined">{{ total }}
          {{
            plural(total, [
              "naslov",
              "naslova",
              "naslovi",
              "naslovov",
            ])
          }}</template>
        <button
          v-if="filtered"
          type="button"
          class="clear"
          @click="emit('reset')"
        >
          Počisti
        </button>
      </span>
    </div>
  </form>
</template>

<style scoped>
/* Changing the plate's size while it sticks makes the page jump. */
.plate {
    --plate-shadow: 0 18px 36px #02030c99;
    display: grid;
    gap: 12px;
    padding: 14px;
    border-radius: 12px;
    background: linear-gradient(#24170fee, #170e0aee);
    box-shadow:
        inset 0 0 0 1px #8a6a3c,
        inset 0 0 0 4px #170e0a,
        inset 0 0 0 5px #d9a84533,
        var(--plate-shadow);
    transition: box-shadow 0.25s;
}
.plate.stuck {
    --plate-shadow: 0 14px 30px #02030ccc;
}
.field {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 5px 5px 5px 16px;
    border-radius: 8px;
    background: linear-gradient(#f3e6c6, #e2cf9f);
    box-shadow: inset 0 1px 2px #6b4a2c66;
}
.field:focus-within {
    box-shadow:
        inset 0 1px 2px #6b4a2c66,
        0 0 0 2px #f4ca83;
}
.lens {
    flex-shrink: 0;
    font-size: 19px;
    color: #7a5a30;
}
input {
    flex: 1;
    min-width: 0;
    padding: 9px 0;
    background: transparent;
    border: 0;
    outline: none;
    font: 17px var(--font-display);
    color: #2a1a0c;
    caret-color: #6e1f23;
    color-scheme: light;
}
input::placeholder {
    color: #7a6446;
    font-style: italic;
}
.go {
    flex-shrink: 0;
    padding: 10px 22px;
    border-radius: 6px;
    background: linear-gradient(#86272c, #5e1a1e);
    color: #ffe6ae;
    font: 700 14px var(--font-crest);
    letter-spacing: 0.05em;
    box-shadow:
        inset 0 1px #ffb3a040,
        0 2px 4px #0006;
}
.go:hover {
    background: linear-gradient(#9a2e33, #6e1f23);
}
.go:focus-visible {
    outline-offset: 2px;
}
.filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}
.chip {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    min-height: 36px;
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid #6b4a2c;
    background: #2a1a12;
    color: #e2d1ae;
    font-size: 14px;
}
.chip:hover,
.chip[aria-expanded="true"] {
    border-color: #d9a845;
    color: #fff0c4;
}
.chip.on {
    border-color: #d9a845;
    background: #3a2614;
    color: #ffd98a;
}
.chip .caret {
    opacity: 0.7;
}
.box {
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border-radius: 4px;
    border: 1px solid currentColor;
    font-size: 12px;
}
.chip.on .box {
    background: #d9a845;
    border-color: #d9a845;
    color: #2a1a0c;
}
.tally {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    margin-left: auto;
    font-size: 13px;
    color: #b9a989;
}
.clear {
    color: #e9c98a;
    text-decoration: underline;
    text-underline-offset: 4px;
}
.clear:hover {
    color: #fff0c4;
}
@media (max-width: 639px) {
    .plate {
        padding: 10px;
        gap: 10px;
    }
    .field {
        padding-left: 12px;
    }
    .go {
        padding: 9px 14px;
    }
    .filters {
        gap: 6px;
    }
    .chip {
        min-height: 34px;
        padding: 6px 10px;
        font-size: 13px;
        gap: 5px;
    }
    .chip > .iconify:first-child {
        display: none;
    }
    .chip .truncate {
        max-width: 13ch;
    }
}
</style>
