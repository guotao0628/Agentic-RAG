<script setup lang="ts">
defineProps<{ name: string }>();
const paths: Record<string, string> = {
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  moon: 'M21 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  menu: 'M2 6h20M2 12h20M2 18h20',
  close: 'M5 5l14 14M19 5 5 19',
  up: 'M5 19 19 5M6 5h13v13',
  down: 'M5 9l7 7 7-7',
  check: 'M4 12l5 5L20 6',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
};
</script>
<template>
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name]" />
  </svg>
</template>
