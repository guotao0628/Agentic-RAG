<script setup lang="ts">
import { rows } from '../data/site';
defineProps<{ n: number }>();
</script>
<template>
  <ol class="outline" lang="zh-CN">
    <li
      v-for="[k, title, page] in rows(n)"
      :key="k"
      :class="{ sub: k.split('.').length === 3 }"
    >
      <b>{{ k }}</b
      ><span>{{ title }}</span
      ><small>{{ page }}</small>
    </li>
  </ol>
</template>
