<!--
  Belle analog dial, drawn after the real widgets (a 126 grid; the numbers are measured on the screenshots):
  - big (belle-ref10): a near black squircle face (#2E2E2E → #1E1E1E → #141414) on a body whose light top edge (#BEBEBE) tapers
    off down the sides and whose dark lip (#252525) shows below; capsule bars at 12, 3, 6 and 9, hair ticks between; the
    date in a small dark squircle before 3 o'clock; white hands, a thin blue second hand with a tail, a white hub with a blue dot
  - small (belle-ref2): the same face without the body, short ticks, round hand ends, a grey second hand without a tail, a grey hub
  `face="none"` draws only the marks and hands. The time comes in as numbers: the widget keeps it running.
-->
<script setup lang="ts">
import { computed, useId } from 'vue';
import { squircleRectPath, FACE_EXPONENT } from '../../squircle';

const props = withDefaults(defineProps<{ h: number; m: number; s: number; date?: number; day?: string; big?: boolean; face?: 'squircle' | 'none'; marks?: boolean }>(), { face: 'squircle', marks: true });
const id = `bd${useId()}`;
const outer = squircleRectPath(126, 126, FACE_EXPONENT), square = squircleRectPath(126, 126, 3.9);
const inner = squircleRectPath(125.2, 117.8, FACE_EXPONENT, 0.4, 2.3);
const win = computed(() => (props.big ? squircleRectPath(16, 16, 2.8, 92, 55.5) : squircleRectPath(25, 25, 2.3, 79.5, 50.5)));
const rot = (deg: number) => `rotate(${deg} 63 63)`;
const hourDeg = computed(() => (props.h % 12) * 30 + props.m / 2 + props.s / 120);
const minDeg = computed(() => props.m * 6 + props.s / 10);
const secDeg = computed(() => props.s * 6);
/** the eight minor ticks: every 30° except the cardinal points; they sit further out, as the squircle is wider there */
const minor = [30, 60, 120, 150, 210, 240, 300, 330];
</script>
<template>
  <svg class="bd" viewBox="0 0 126 126" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}b`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C4C4C4" /><stop offset=".06" stop-color="#B0B0B0" /><stop offset=".3" stop-color="#4A4A4A" /><stop offset=".5" stop-color="#2B2B2B" /><stop offset="1" stop-color="#252525" /></linearGradient>
      <linearGradient :id="`${id}f`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E2E2E" /><stop offset=".5" stop-color="#1E1E1E" /><stop offset="1" stop-color="#141414" /></linearGradient>
      <linearGradient :id="`${id}s`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#323234" /><stop offset=".5" stop-color="#1A1A1B" /><stop offset="1" stop-color="#050505" /></linearGradient>
      <linearGradient :id="`${id}w`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" :stop-color="big ? '#363636' : '#101010'" /><stop offset=".5" :stop-color="big ? '#202020' : '#151515'" /><stop offset="1" :stop-color="big ? '#191919' : '#262626'" /></linearGradient>
      <filter :id="`${id}h`" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy=".8" stdDeviation=".6" flood-color="#000" flood-opacity=".5" /></filter>
    </defs>
    <template v-if="face === 'squircle' && big">
      <path :d="outer" :fill="`url(#${id}b)`" />
      <path :d="inner" :fill="`url(#${id}f)`" />
    </template>
    <path v-else-if="face === 'squircle'" :d="square" :fill="`url(#${id}s)`" stroke="#0C0C0C" stroke-width=".8" />
    <g v-if="marks && big" stroke-linecap="round">
      <line v-for="(a, i) in [0, 90, 180, 270]" :key="a" x1="63" y1="9.1" x2="63" y2="13.3" :stroke="i ? '#B4B4B4' : '#E6E6E6'" stroke-width="2.1" :transform="rot(a)" />
      <line v-for="a in minor" :key="a" x1="63" y1="4.8" x2="63" y2="7.2" stroke="#C8C8C8" stroke-width=".6" :transform="rot(a)" />
    </g>
    <g v-else-if="marks" stroke-linecap="round" stroke="#E8E8E8">
      <line v-for="a in [0, 90, 180, 270]" :key="a" x1="63" y1="9.6" x2="63" y2="12.8" stroke-width="2.4" :transform="rot(a)" />
      <line v-for="a in minor" :key="a" x1="63" y1="5.4" x2="63" y2="7.2" stroke-width="1.6" stroke-opacity=".8" :transform="rot(a)" />
    </g>
    <text v-if="day" x="26.5" y="67" text-anchor="middle" font-size="9.4" fill="#C8C8C8">{{ day }}</text>
    <g v-if="date !== undefined">
      <path :d="win" :fill="`url(#${id}w)`" /><path v-if="big" d="M93 67.5Q94 71.3 100 71.3T107 67.5" fill="none" stroke="#8A8A8A" stroke-width=".5" />
      <text :x="big ? 100 : 94" :y="big ? 67 : 67.4" text-anchor="middle" :font-size="big ? 10.4 : 12.5" fill="#F4F4F4">{{ date }}</text>
    </g>
    <template v-if="big || face === 'none'">
      <line class="bd-second" x1="63" y1="82.5" x2="63" y2="7" stroke="#4B8FD6" stroke-width=".8" :transform="rot(secDeg)" />
      <g :filter="`url(#${id}h)`">
        <rect class="bd-hour" x="61.1" y="30" width="3.8" height="33" rx=".9" fill="#F4F4F4" :transform="rot(hourDeg)" />
        <rect class="bd-minute" x="61.85" y="7" width="2.3" height="56" rx=".6" fill="#fff" :transform="rot(minDeg)" />
        <circle cx="63" cy="63" r="4.9" fill="#fff" stroke="#BDBDBD" stroke-width=".6" />
      </g>
      <circle cx="63" cy="63" r="1.6" fill="#4B8FD6" />
    </template>
    <template v-else>
      <g :filter="`url(#${id}h)`" stroke-linecap="round">
        <line class="bd-hour" x1="63" y1="63" x2="63" y2="27.5" stroke="#fff" stroke-width="4.2" :transform="rot(hourDeg)" />
        <line class="bd-minute" x1="63" y1="63" x2="63" y2="14" stroke="#fff" stroke-width="3" :transform="rot(minDeg)" />
        <line class="bd-second" x1="63" y1="63" x2="63" y2="11" stroke="#B9B9B9" stroke-width="1.8" :transform="rot(secDeg)" />
      </g>
      <circle cx="63" cy="63" r="4.6" fill="#D0D0D0" /><circle cx="63" cy="63" r="2" fill="#8C8C8C" />
    </template>
  </svg>
</template>
<style scoped>
.bd { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.bd text { font-family: var(--hd-font-family-base); }
</style>
