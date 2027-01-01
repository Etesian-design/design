<!--
  Belle digital clock (belle-ref10, 308 × 122): a dark frame sloping in to a glass whose upper half is lit (#3A3A3A over #252525);
  the hours, the minutes and the date in recessed boxes, in green, in the system's own typeface (not an LCD one).
-->
<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ h: string; m: string; date: string }>();
const id = `bl${useId()}`;
</script>
<template>
  <svg class="blcd" viewBox="0 0 308 122" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}f`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3A3A" /><stop offset=".5" stop-color="#303030" /><stop offset=".51" stop-color="#1D1D1D" /><stop offset=".8" stop-color="#262626" /><stop offset="1" stop-color="#3E3E3E" /></linearGradient>
      <linearGradient :id="`${id}g`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#383838" /><stop offset=".5" stop-color="#3C3C3C" /><stop offset=".505" stop-color="#292929" /><stop offset="1" stop-color="#232323" /></linearGradient>
      <linearGradient :id="`${id}b`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#282828" /><stop offset=".2" stop-color="#3A3A3A" /><stop offset=".49" stop-color="#454545" /><stop offset=".5" stop-color="#2D2D2D" /><stop offset="1" stop-color="#1A1A1A" /></linearGradient>
      <linearGradient :id="`${id}t`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1CAC55" /><stop offset="1" stop-color="#08A23F" /></linearGradient>
    </defs>
    <rect x=".7" y=".7" width="306.6" height="120.6" rx="15" :fill="`url(#${id}f)`" stroke="#4A4A4A" stroke-width="1.2" />
    <path d="M19 3H289V15H19Z" fill="#050505" /><path d="M15 110H293V113H15Z" fill="#1B1B1B" />
    <path d="M9 112Q11 117.5 20 117.5H288Q297 117.5 299 112" fill="none" stroke="#555" stroke-width=".8" />
    <rect x="12" y="15" width="284" height="96" rx="4" fill="#1F1F1F" stroke="#4C4C4C" stroke-width="1" />
    <rect x="16" y="18.5" width="276" height="88" rx="1.5" :fill="`url(#${id}g)`" stroke="#191919" stroke-width="1" />
    <g stroke="#1C1C1C" stroke-width="1" :fill="`url(#${id}b)`"><rect x="26" y="25" width="72" height="74" rx="5" /><rect x="111" y="25" width="72" height="74" rx="5" /><rect x="191.5" y="76" width="89" height="23" rx="3.5" fill="#191919" /></g>
    <g :fill="`url(#${id}t)`" text-anchor="middle"><text x="62" y="84" font-size="62">{{ h }}</text><text x="147" y="84" font-size="62">{{ m }}</text><text x="236" y="93.5" font-size="17.5">{{ date }}</text>
      <rect x="102.3" y="51" width="4.2" height="4.2" /><rect x="102.3" y="69" width="4.2" height="4.2" /></g>
  </svg>
</template>
<style scoped>.blcd { display: block; width: 100%; height: 100%; } .blcd text { font-family: var(--hd-font-family-base); }</style>
