<script setup lang="ts">
/**
 * InfoButton. N9-original (Settings, beside Flight mode): a small filled dark squircle with a bold white "i". It sits at
 * the end of a row or a heading and opens the guide for just that part, so the page itself carries no explanations.
 * `label` names what it explains ("About Flight mode").
 */
withDefaults(defineProps<{ label: string; size?: number }>(), { size: 30 });
defineEmits<{ click: [e: MouseEvent] }>();
</script>
<template>
  <button type="button" class="hd-info-button hd-squircle hd-focusable" :aria-label="label" :title="label"
    :style="{ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.6) + 'px' }"
    @click="(e: MouseEvent) => $emit('click', e)">i</button>
</template>
<style>
.hd-info-button {
  display: inline-grid; place-items: center; flex: none; border: 0; padding: 0; cursor: pointer;
  background: linear-gradient(#4a4a4c, #2c2c2e); color: #fff;
  font-family: var(--hd-font-family-base); font-weight: 700; line-height: 1;
}
.hd-info-button:active { filter: brightness(.7); }
</style>
