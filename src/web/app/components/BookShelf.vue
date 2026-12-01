<script setup lang="ts">
import type { BookSummaryDto } from '#shared/types/dto'

const props = defineProps<{ books: BookSummaryDto[], showLibrary?: boolean }>()
const entries = computed(() =>
  props.books.map(book => ({ book, availability: bookAvailability(book) })),
)
</script>

<template>
  <div class="bookcase">
    <ul class="shelf">
      <li
        v-for="{ book, availability } in entries"
        :key="`${book.libraryId}-${book.id}`"
        class="slot"
      >
        <NuxtLink
          :to="libraryPath(book.libraryId, '/books/' + book.id)"
          class="book"
        >
          <div class="jacket">
            <BookCover
              :book="book"
              :style="{ viewTransitionName: 'book-' + book.id }"
            />
          </div>
          <div
            class="plank"
            aria-hidden="true"
          />
          <div class="tag">
            <h3>{{ book.title }}</h3>
            <p>{{ book.authors }}</p>
            <p
              v-if="showLibrary"
              class="origin"
            >
              {{ book.libraryName }}
            </p>
            <span
              class="availability"
              :data-tone="availability.tone"
            ><i />{{ availability.label }}</span>
          </div>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.bookcase {
    position: relative;
    padding: 20px 0 4px;
    border-radius: 6px;
    background:
        linear-gradient(
            90deg,
            #00000080,
            transparent 6%,
            transparent 94%,
            #00000080
        ),
        linear-gradient(#2a1a12, #1a100b);
    box-shadow:
        inset 0 0 0 1px #4a2f1c,
        0 30px 50px -20px #02030ccc;
}
.bookcase::before,
.bookcase::after {
    content: "";
    position: absolute;
    top: -8px;
    bottom: -8px;
    width: 12px;
    border-radius: 3px;
    background: linear-gradient(90deg, #4a2f1c, #8a5f37 45%, #3a2416);
    box-shadow: 0 6px 12px #0009;
}
.bookcase::before {
    left: -6px;
}
.bookcase::after {
    right: -6px;
}
.shelf {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    list-style: none;
    margin: 0;
    padding: 0 12px;
}
.slot {
    min-width: 0;
    animation: arrive 0.45s var(--ease-out-expo) both;
}
.book {
    display: flex;
    flex-direction: column;
    height: 100%;
    outline: none;
}
.jacket {
    width: 72%;
    margin: 0 auto;
    transform-origin: 50% 100%;
    filter: drop-shadow(3px 5px 3px #0009);
    transition:
        transform 0.3s var(--ease-out-expo),
        filter 0.3s;
}
.book:hover .jacket,
.book:focus-visible .jacket {
    transform: translateY(-10px);
    filter: drop-shadow(8px 14px 8px #000b);
}
.book:focus-visible .jacket {
    outline: 2px solid #f4ca83;
    outline-offset: 4px;
    border-radius: 4px;
}
.plank {
    height: 14px;
    margin: 0 -1px;
    background: linear-gradient(#b48a52, #7a5431 30%, #4a2f1c);
    box-shadow: 0 6px 8px #0008;
}
.tag {
    flex: 1;
    padding: 12px 8px 28px;
    text-align: center;
}
.tag h3 {
    font: 400 17px/1.2 var(--font-display);
    color: #f6e5c4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-wrap: balance;
}
.tag p {
    margin-top: 4px;
    font-size: 12.5px;
    color: #cbb895;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.tag .origin {
    font-size: 11.5px;
    color: #a99877;
}
.availability {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    font-size: 12px;
    font-weight: 600;
    color: #cdbfa5;
}
.availability i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
}
[data-tone="available"] {
    color: #b3d3a3;
}
[data-tone="held"] {
    color: #f8d48a;
}
[data-tone="overdue"],
[data-tone="out"] {
    color: #f3a891;
}
[data-tone="queued"] {
    color: #b3d2dc;
}
[data-tone="mine"] {
    color: #f1dfba;
}
@keyframes arrive {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
}
@media (max-width: 639px) {
    .shelf {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        padding: 0 8px;
    }
    .jacket {
        width: 70%;
    }
    .tag {
        padding: 10px 6px 22px;
    }
    .tag h3 {
        font-size: 15px;
    }
}
</style>
