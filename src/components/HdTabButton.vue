<script setup lang="ts">
/** TabButton: one tab in a TabBar (role=tab). N9-original: icon tab in the toolbar, or text segment (ButtonRow). */
import { onMounted, ref } from 'vue';
import HdIcon from './HdIcon.vue';
const el = ref<HTMLButtonElement>();
/** a tab needs a tablist around it; in a toolbar mixing tabs and tool icons (no tablist) it is a toggle button instead */
const inList = ref(true);
onMounted(() => { inList.value = !!el.value?.parentElement?.closest('[role="tablist"]'); });
defineProps<{ label: string; icon?: string; selected?: boolean; controls?: string; id?: string; /** the label under the icon (third-party apps, AccuWeather): short words only */ showLabel?: boolean }>();
defineEmits<{ click: [] }>();
</script>
<template>
  <button ref="el" type="button" :role="inList ? 'tab' : undefined" class="hd-tab-button hd-focusable" :id="id" :class="{ 'is-selected': selected, 'hd-tab-button--icon': icon, 'hd-tab-button--labelled': icon && showLabel }"
    :aria-selected="inList ? (selected ? 'true' : 'false') : undefined" :aria-pressed="inList ? undefined : (selected ? 'true' : 'false')"
    :aria-controls="inList ? controls : undefined" :tabindex="inList && !selected ? -1 : 0"
    :aria-label="icon && !showLabel ? label : undefined" :title="icon && !showLabel ? label : undefined" @click="$emit('click')">
    <HdIcon v-if="icon" :name="icon" :size="showLabel ? 20 : 24" /><span v-if="!icon || showLabel" :class="{ 'hd-tab-button__label': showLabel }">{{ label }}</span>
  </button>
</template>
<style>
.hd-tab-button {
  /* 50 x n9px tall (camera settings): 33px; 13px bold text centred, at least 11px either side */
  flex: 1 1 0; min-height: 33px; min-width: var(--hd-size-touch-target); padding: 0 var(--hd-space-xlarge);
  border: 1px solid var(--hd-c-button-border); margin-left: -1px; background: var(--hd-c-button-bg); color: var(--hd-c-button-fg);
  font: var(--hd-font-weight-bold) var(--hd-font-size-small)/1 var(--hd-font-family-base); cursor: pointer;
}
.hd-tab-button:first-child { border-radius: var(--hd-radius-control) 0 0 var(--hd-radius-control); margin-left: 0; }
.hd-tab-button:last-child { border-radius: 0 var(--hd-radius-control) var(--hd-radius-control) 0; }
.hd-tab-button.is-selected { background: var(--hd-accent-fill); color: #fff; border-color: transparent; }
/* inside a segmented group: square inner edges, one 1px divider, the group owns the rim and lighting */
.hd-tab-bar--segments > .hd-tab-button { margin: 0; border: 0; border-radius: 0; background: var(--hd-lit-fill); }
.hd-tab-bar--vertical > .hd-tab-button + .hd-tab-button { border-left: 0; border-top: 1px solid var(--hd-btn-rim); }
/* N9 (camera settings, status menu profile): the selected segment is FLAT accent, no gloss, no highlight */
.hd-tab-bar--segments > .hd-tab-button.is-selected { background: var(--hd-accent-fill); box-shadow: none !important; color: #fff; }
.hd-tab-bar--segments > .hd-tab-button:hover:not(.is-selected) { background: linear-gradient(color-mix(in srgb, var(--hd-c-fg) 6%, transparent) 0 0), var(--hd-lit-fill); }
/* Icon tab (toolbar, N9): the selected tab is a lighter FULL-HEIGHT cell with square edges across the tab's width,
   not a shape behind the icon. */
.hd-tab-button--icon { align-self: stretch; min-width: 64px; height: auto; border: 0; border-radius: 0; background: transparent; color: inherit; opacity: .6; }
.hd-tab-button--icon:hover { background: color-mix(in srgb, var(--hd-c-pressed) 50%, transparent); }
/* the N9 bottom bar's selected cell: square, the full cell (as the Quasar footer tabs) */
.hd-tab-button--icon, .hd-tab-button--icon:first-child, .hd-tab-button--icon:last-child { border-radius: 0; }
.hd-tab-button--icon.is-selected { background: var(--hd-tab-selected, linear-gradient(rgba(255,255,255,.22), rgba(255,255,255,.08))); color: inherit; opacity: 1; }
.hd-tab-button--labelled { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 0 2px; }
/* AccuWeather on the N9: an icon about 27 n9px over a one-line label about 16 n9px, light, inside the 72 n9px bar */
.hd-tab-button__label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: var(--hd-font-weight-light) var(--hd-font-size-xsmall)/1 var(--hd-font-family-light); }
</style>
