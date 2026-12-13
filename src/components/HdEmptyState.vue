<script setup lang="ts">
/**
 * EmptyState (N9, n9-messaging-empty.png): the whole app area, no header or toolbar. Dark charcoal #1A1A1C with faint
 * diagonal stripes that strengthen towards the bottom; a huge thin LIGHT text (56 n9px ≈ 37px), grey #8A8A8A, centred,
 * about three lines; the actions are stacked dark lit buttons (320 × 50 n9px ≈ 213 × 33px, 14 n9px ≈ 9px apart) in the
 * lower third. Use it for the first run of an app that has nothing to show yet.
 */
import HdButton from './HdButton.vue';
withDefaults(defineProps<{ text: string; actions?: string[] }>(), { actions: () => [] });
defineEmits<{ action: [label: string] }>();
</script>
<template>
  <section class="hd-empty-state">
    <p class="hd-empty-state__text">{{ text }}</p>
    <div v-if="actions.length || $slots.default" class="hd-empty-state__actions">
      <slot><HdButton v-for="a in actions" :key="a" variant="dark" class="hd-empty-state__btn" @click="$emit('action', a)">{{ a }}</HdButton></slot>
    </div>
  </section>
</template>
<style>
.hd-empty-state { position: relative; flex: 1; min-height: 0; height: 100%; display: flex; flex-direction: column; align-items: center; color: #8A8A8A;
  background: repeating-linear-gradient(-60deg, rgba(255,255,255,0) 0 5px, rgba(255,255,255,.035) 5px 7px), #1A1A1C; }
.hd-empty-state::before { content: ''; position: absolute; inset: 0; background: linear-gradient(#1A1A1C 25%, rgba(26,26,28,0) 100%); pointer-events: none; }
.hd-empty-state__text { position: relative; flex: 1.6; display: flex; align-items: center; margin: 0; padding: 0 4px; text-align: center; font: 200 37px/1.2 var(--hd-font-family-light); }
.hd-empty-state__actions { position: relative; flex: 1; display: flex; flex-direction: column; gap: 9px; justify-content: flex-start; width: 67%; }
/* HdButton variant="dark" at 50 n9px, lit lighter than the edit bar's (sampled from n9-messaging-empty.png: #393839 at the
   top to #181818, a bright rim along the top edge) */
.hd-empty-state__btn.hd-button { --hd-btn-h: 33px; height: 33px; padding: 0; }
.hd-empty-state__btn.hd-button--dark.hd-sqf { --hd-sqf-fill: linear-gradient(#393839, #292829 50%, #181818); --hd-sqf-edge: linear-gradient(#6B6D6B, #393839 35%, #292829); }
</style>
