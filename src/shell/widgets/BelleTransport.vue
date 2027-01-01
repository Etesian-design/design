<!--
  Belle music buttons (belle-ref7, belle-music-widget-large): previous, a larger play / pause, next: round black buttons lit from
  the top, straight on the panel, close together, with silver glyphs. Each keeps a 44px touch area.
  Glyphs: Material Design Icons (Apache-2.0).
-->
<script setup lang="ts">
import { useId } from 'vue';

withDefaults(defineProps<{ playing?: boolean; disabled?: boolean; big?: number; small?: number }>(), { big: 62, small: 42 });
/** 0 previous, 1 play / pause, 2 next */
const emit = defineEmits<{ press: [index: number] }>();
const id = `bt${useId()}`;
const PREV = 'M6,18V6H8V18H6M9.5,12L18,6V18L9.5,12Z', NEXT = 'M16,18H18V6H16M6,18L14.5,12L6,6V18Z', PAUSE = 'M14,19H18V5H14M6,19H10V5H6V19Z', PLAY = 'M8,5.14V19.14L19,12.14L8,5.14Z';
</script>
<template>
  <span class="btr">
    <button v-for="(g, i) in [PREV, playing ? PAUSE : PLAY, NEXT]" :key="i" type="button" class="bw-hit" :aria-label="['Previous', playing ? 'Pause' : 'Play', 'Next'][i]" :disabled="disabled" @click="emit('press', i)">
      <i class="btr__b" :class="{ 'is-dim': disabled }" :style="{ width: `${i === 1 ? big : small}px`, height: `${i === 1 ? big : small}px` }"><svg viewBox="0 0 24 24" :width="(i === 1 ? big : small) * .58"><defs><linearGradient :id="`${id}${i}`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E8E8E" /><stop offset="1" stop-color="#F2F2F2" /></linearGradient></defs><path :d="g" :fill="`url(#${id}${i})`" /></svg></i>
    </button>
  </span>
</template>
<style scoped>
.btr { display: flex; align-items: center; justify-content: center; gap: 2px; }
.btr__b { display: grid; place-items: center; border-radius: 50%; background: linear-gradient(#383838, #262626 25%, #141414 60%, #0D0D0D); box-shadow: 0 0 0 1px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.1); }
.btr__b.is-dim svg { opacity: .4; }
</style>
