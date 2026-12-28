<template>
  <svg
    class="app-logo"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 64 64"
    :width="dimension"
    :height="dimension"
    :role="ariaLabel ? 'img' : undefined"
    :aria-label="ariaLabel || undefined"
    :aria-hidden="ariaLabel ? undefined : 'true'"
    focusable="false"
  >
    <rect
      x="2"
      y="2"
      width="60"
      height="60"
      rx="16"
      fill="var(--brand-primary, #065F46)"
      stroke="rgba(255,255,255,0.14)"
      stroke-width="1.5"
    />
    <path
      d="M16.5 29a15.5 15.5 0 0 1 31 0"
      fill="none"
      stroke="#ffffff"
      stroke-width="3.6"
      stroke-linecap="round"
    />
    <rect x="13.5" y="27" width="6" height="12" rx="3" fill="#ffffff" />
    <rect x="44.5" y="27" width="6" height="12" rx="3" fill="#ffffff" />
    <circle cx="32" cy="26.5" r="5.2" fill="#ffffff" />
    <path
      d="M23.5 40.5c0-3.6 3.8-6.3 8.5-6.3s8.5 2.7 8.5 6.3a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"
      fill="#ffffff"
    />
    <path
      d="M47.5 38v2.5c0 4-3 7-7 7h-5.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="3"
      stroke-linecap="round"
    />
    <rect x="29" y="45.2" width="7.5" height="4.6" rx="2.3" fill="#ffffff" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    size?: number | string;
    ariaLabel?: string;
  }>(),
  {
    size: 32,
  },
);

const dimension = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size));
</script>

<style scoped lang="scss">
.app-logo {
  display: block;
  flex-shrink: 0;
}
</style>
