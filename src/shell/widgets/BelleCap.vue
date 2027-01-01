<!--
  Belle toggle cap, measured from the 701's switch art (nfcapplication .nvg, a 72 × 82 face): a blue-grey metal squircle
  (n = 2.95, #A6B6C1 → #555E70) in a well. On: the cap sits up and the well glows blue below it, brightest at the bottom (#2FA7DD → #2F86DD → #355CA6).
  Off: the cap sits down in a dark well (#4E5662, rim #808C9A). Stretches to any size; never a rounded rectangle.
  The glyph is light grey, cut into the metal, when off and flat blue when on (belle-ref7, belle-ref9). tint="lime": the Wi-Fi
  widget's power button, a green glow and glyph (belle-ref2). tint="dark": the switches row (belle-ref4), dark caps in a black
  well, a blue crescent under the ones that are on.
  A flip slides the cap and fades the glow in 180 ms (the ROM's BelleCap.kt does the same), so it answers the finger.
-->
<script setup lang="ts">
import { useId } from 'vue';
import { squircleRectPath } from '../../squircle';

const props = withDefaults(defineProps<{ on?: boolean; tint?: 'blue' | 'lime' | 'dark' }>(), { tint: 'blue' });
const n = 2.95, id = `bc${useId()}`;
const body = squircleRectPath(72, 82, n);
const well = squircleRectPath(66, 76, n, 3, 3);
const capOn = squircleRectPath(64, 64, n, 4, 4);
const darkOn = squircleRectPath(70, 80, n, 1, 1), darkOff = squircleRectPath(69, 79, n, 1.5, 1.5), darkCap = squircleRectPath(66, 65, n, 3, 3);
</script>
<template>
  <span class="bcap" :class="[{ on: props.on }, `bcap--${tint}`]">
    <svg v-if="tint === 'dark'" viewBox="0 0 72 82" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient :id="`${id}m`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#363638" /><stop offset=".12" stop-color="#2F2F31" /><stop offset="1" stop-color="#202022" /></linearGradient>
        <linearGradient :id="`${id}b`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2D6C" /><stop offset=".6" stop-color="#35599C" /><stop offset=".9" stop-color="#4374AF" /><stop offset="1" stop-color="#2C4F80" /></linearGradient>
      </defs>
      <path :d="body" fill="#111" stroke="#2A2A2A" stroke-width=".8" />
      <path :d="darkOff" fill="#010101" />
      <path class="bcap__glow" :d="darkOn" :fill="`url(#${id}b)`" />
      <g class="bcap__cap"><path :d="darkCap" :fill="`url(#${id}m)`" stroke="#0A0A0B" stroke-width=".8" /></g>
    </svg>
    <svg v-else viewBox="0 0 72 82" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient :id="`${id}m`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A6B6C1" /><stop offset="1" stop-color="#555E70" /></linearGradient>
        <linearGradient :id="`${id}b`" x1="0" y1="1" x2="0" y2="0"><template v-if="tint === 'lime'"><stop offset="0" stop-color="#B2D21F" /><stop offset=".2" stop-color="#9CC31C" /><stop offset="1" stop-color="#5E8F2A" /></template><template v-else><stop offset="0" stop-color="#2FA7DD" /><stop offset=".16" stop-color="#2F86DD" /><stop offset="1" stop-color="#355CA6" /></template></linearGradient>
        <linearGradient :id="`${id}g`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient>
      </defs>
      <path :d="body" :fill="`url(#${id}m)`" stroke="#010101" stroke-opacity=".3" />
      <path :d="well" fill="#4E5662" stroke="#808C9A" stroke-width=".8" />
      <path class="bcap__glow" :d="well" :fill="`url(#${id}b)`" :stroke="tint === 'lime' ? '#6F9A35' : '#355CA6'" stroke-width=".8" />
      <g class="bcap__cap">
        <path :d="capOn" :fill="`url(#${id}m)`" stroke="#010101" stroke-opacity=".3" />
        <path :d="capOn" :fill="`url(#${id}g)`" />
      </g>
    </svg>
    <span class="bcap__glyph"><slot /></span>
  </span>
</template>
<style scoped>
.bcap { position: relative; display: block; }
.bcap svg { position: absolute; inset: 0; width: 100%; height: 100%; }
/* the glyph rides on the cap: up when on, pressed down when off */
.bcap__glyph { position: absolute; left: 0; right: 0; top: 5%; height: 78%; display: grid; place-items: center; color: #BDC1C4; filter: drop-shadow(0 -1px .3px rgba(30,38,48,.55)); }
.bcap:not(.on) .bcap__glyph { top: 17%; }
/* off: the cap 10 units down (y 14), the glow out; both move in 180 ms */
.bcap__cap { transition: transform .18s cubic-bezier(.2, .7, .3, 1); }
.bcap:not(.on) .bcap__cap { transform: translateY(10px); }
.bcap__glow { transition: opacity .18s ease-out; }
.bcap:not(.on) .bcap__glow { opacity: 0; }
.bcap__glyph { transition: top .18s cubic-bezier(.2, .7, .3, 1), color .18s; }
@media (prefers-reduced-motion: reduce) { .bcap__cap, .bcap__glow, .bcap__glyph { transition: none; } }
.bcap.on .bcap__glyph { color: #3A76C4; filter: drop-shadow(0 -1px .3px rgba(28,52,92,.6)); }
.bcap--lime.on .bcap__glyph { color: #6FA52E; filter: drop-shadow(0 -1px .3px rgba(40,70,20,.55)); }
.bcap--dark .bcap__glyph { color: #646464; filter: none; }
.bcap--dark.on .bcap__glyph { color: #4C88C2; filter: none; }
.bcap--dark:not(.on) .bcap__cap { transform: translateY(9px); }
</style>
