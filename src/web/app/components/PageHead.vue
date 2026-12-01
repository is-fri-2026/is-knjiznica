<script setup lang="ts">
defineProps<{
  title?: string
  lead?: string
  eyebrow?: string
  back?: { to: string, label: string }
}>()
</script>

<template>
  <header class="page-head">
    <UButton
      v-if="back"
      :to="back.to"
      color="neutral"
      variant="link"
      icon="i-lucide-arrow-left"
      class="page-back"
    >
      {{ back.label }}
    </UButton>
    <div class="page-head-row">
      <div class="min-w-0">
        <p
          v-if="eyebrow || $slots.eyebrow"
          class="page-eyebrow"
        >
          <slot name="eyebrow">
            {{ eyebrow }}
          </slot>
        </p>
        <h1 class="page-title">
          <slot name="title">
            {{ title }}
          </slot>
        </h1>
        <div
          v-if="lead || $slots.lead"
          class="page-lead"
        >
          <slot name="lead">
            {{ lead }}
          </slot>
        </div>
      </div>
      <div
        v-if="$slots.actions"
        class="page-actions"
      >
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.page-head {
    margin-bottom: 2rem;
}
.page-back {
    margin: 0 0 0.75rem -0.625rem;
}
.page-head-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem 1.5rem;
}
.page-eyebrow {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.625rem;
    font: 700 0.75rem/1.2 var(--font-crest);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-brass-300);
}
.page-title {
    font-family: var(--font-display);
    font-weight: 400;
    font-size: clamp(2.25rem, 1.6rem + 2vw, 3.25rem);
    line-height: 1.08;
    letter-spacing: -0.025em;
    text-wrap: balance;
    color: var(--color-ink-50);
}
.page-lead {
    margin-top: 0.75rem;
    max-width: 62ch;
    line-height: 1.6;
    color: var(--color-ink-300);
}
.page-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}
</style>
