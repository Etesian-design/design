<!--
  Belle flip clock (belle-ref1, 303 × 123): two black tiles, drawn in at the hinge on their outer sides; the upper flap lit from
  the top, a light line along its edge, the lower flap black with a light bottom; semi-bold digits, grey on the upper flap and white below; the
  date in grey under the minutes.
-->
<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ h: string; m: string; date: string }>();
const id = `bf${useId()}`;
/** the left tile, 150 × 123; the right one is its mirror image */
const TILE = 'M24 0H137Q150 0 150 13V109Q150 123 136 123H25Q5 123 3.4 105C2.6 90 6 72 5.6 55C5.4 44 .2 38 .2 26Q1 0 24 0Z';
</script>
<template>
  <svg class="bflip" viewBox="0 0 303 126" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}t`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#353535" /><stop offset=".25" stop-color="#242424" /><stop offset=".44" stop-color="#0E0E0E" /><stop offset=".45" stop-color="#111" /><stop offset=".78" stop-color="#040404" /><stop offset=".86" stop-color="#161616" /><stop offset="1" stop-color="#434342" /></linearGradient>
      <linearGradient :id="`${id}n`" gradientUnits="userSpaceOnUse" x1="0" y1="32" x2="0" y2="86"><stop offset="0" stop-color="#EAEAEA" /><stop offset=".43" stop-color="#B8B8B8" /><stop offset=".44" stop-color="#F2F2F2" /><stop offset="1" stop-color="#fff" /></linearGradient>
      <linearGradient :id="`${id}d`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E6E6E" /><stop offset="1" stop-color="#A8A8A8" /></linearGradient>
      <filter :id="`${id}s`" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.2" flood-color="#000" flood-opacity=".6" /></filter>
    </defs>
    <g v-for="i in 2" :key="i" :transform="i === 1 ? undefined : 'translate(303 0) scale(-1 1)'">
      <path :d="TILE" fill="#000" transform="translate(0 2)" :filter="`url(#${id}s)`" />
      <path :d="TILE" :fill="`url(#${id}t)`" />
      <rect x="9.5" y="44" width="3" height="21" rx="1.2" fill="#000" fill-opacity=".75" /><rect x="143" y="44" width="3" height="21" rx="1.2" fill="#000" fill-opacity=".75" />
    </g>
    <g class="bflip__n" text-anchor="middle" font-weight="600" font-size="78" :fill="`url(#${id}n)`"><text x="80" y="86">{{ h }}</text><text x="226" y="86">{{ m }}</text></g>
    <path d="M5.5 54.6H150M153 54.6H297.5" stroke="#9A9A9A" stroke-width=".9" />
    <text class="bflip__d" x="226" y="112" text-anchor="middle" font-size="18.5" :fill="`url(#${id}d)`">{{ date }}</text>
  </svg>
</template>
<style scoped>.bflip { display: block; width: 100%; height: 100%; } .bflip text { font-family: var(--hd-font-family-base); }</style>
