<script setup lang="ts">
/** Several things on their way to a workspace, under the pointer: the first three with their app's icon, and how many there are. */
import HdCountBubble from '../../components/HdCountBubble.vue';
import HdIcon from '../../components/HdIcon.vue';
import HdSquircle from '../../components/HdSquircle.vue';
import type { IconTone } from '../../lighting';
defineProps<{ things: { title: string; icon: string; color: string; tone?: IconTone }[]; x: number; y: number }>();
</script>
<template>
  <div class="x-aidrag" :style="{ left: `${x}px`, top: `${y}px` }" aria-hidden="true">
    <div v-for="(t, i) in things.slice(0, 3)" :key="i" class="x-aidrag__c"><HdSquircle :size="26" :color="t.color" lighting="lit" :tone="t.tone"><HdIcon :name="t.icon" :size="14" :lit="t.tone === 'light' ? 'dark' : true" /></HdSquircle><span>{{ t.title }}</span></div>
    <HdCountBubble v-if="things.length > 1" class="x-aidrag__n" :value="things.length" />
  </div>
</template>
<style>
.x-aidrag { position: absolute; z-index: 47; width: 200px; pointer-events: none; }
.x-aidrag__c { display: flex; align-items: center; gap: 9px; padding: 8px 10px; margin-top: -6px; border-radius: var(--hd-radius-card); background: linear-gradient(var(--hd-surface-overlay), var(--hd-surface-overlay)), var(--hd-surface-home); color: var(--hd-c-fg); box-shadow: var(--hd-shadow-overlay), 0 0 0 1px var(--hd-c-divider); font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); }
.x-aidrag__c > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.3; }
.x-aidrag__c:nth-child(1) { margin: 0 0 0 0; }
.x-aidrag__c:nth-child(2) { margin-left: 8px; }
.x-aidrag__c:nth-child(3) { margin-left: 16px; }
.x-aidrag__n { position: absolute; right: -8px; top: -10px; }
</style>
