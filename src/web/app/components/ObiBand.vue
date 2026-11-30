<script setup lang="ts">
import type { ObiStatus } from '~/utils/status'

/** The paper belt on a Japanese book; here it carries availability. Sits at the foot of a cover. */
defineProps<{ status: ObiStatus, size?: 'sm' | 'lg' }>()
</script>

<template>
  <div
    class="obi absolute inset-x-0 bottom-0 flex flex-col justify-center border-t-2 border-ink-950"
    :class="[obiClasses[status.tone], size === 'lg' ? 'h-[24%] px-[7%]' : 'h-[27%] px-[8%]']"
  >
    <strong
      class="font-display block truncate leading-none"
      :class="size === 'lg' ? 'text-[max(14px,9cqw)]' : 'text-[max(11px,10cqw)]'"
    >
      {{ status.headline }}
    </strong>
    <span
      class="mt-[2.5cqw] block truncate font-bold leading-tight"
      :class="size === 'lg' ? 'text-[max(10px,5cqw)]' : 'text-[max(9px,6.2cqw)]'"
    >
      {{ status.detail }}
    </span>
  </div>
</template>
