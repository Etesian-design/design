<script setup lang="ts">
/**
 * TabBar. Segmented text tabs (N9 ButtonRow/TabBarLayout) or icon tabs inside the ToolBar.
 * Keyboard (extrapolated, WAI-ARIA tabs): Left/Right/Home/End move and select.
 */
import { ref, onMounted, onUpdated } from 'vue';
import HdTabButton from './HdTabButton.vue';
export interface HdTab { id: string; label: string; icon?: string }
/** variant 'overlay': the N9 camera's switch over a picture (photo/video): a dark see-through group with a thin light rim,
 *  the selected option a white squircle inside it, its icon dark. */
const props = withDefaults(defineProps<{ tabs: HdTab[]; modelValue: string; label?: string; idPrefix?: string; vertical?: boolean; variant?: 'default' | 'overlay' }>(), { label: 'Tabs', idPrefix: 'hd-tab', vertical: false, variant: 'default' });
const emit = defineEmits<{ 'update:modelValue': [id: string] }>();
const bar = ref<HTMLElement>();
/* aria-controls only names a panel that is on the page (a missing id is an invalid reference) */
const panels = ref<Set<string>>(new Set());
function findPanels() {
  const next = new Set(props.tabs.map((t) => `${props.idPrefix}-${t.id}-panel`).filter((id) => document.getElementById(id)));
  if ([...next].join() !== [...panels.value].join()) panels.value = next;
}
onMounted(findPanels); onUpdated(findPanels);
function onKey(e: KeyboardEvent) {
  const i = props.tabs.findIndex((t) => t.id === props.modelValue);
  let n = i;
  const next = props.vertical ? 'ArrowDown' : 'ArrowRight', prev = props.vertical ? 'ArrowUp' : 'ArrowLeft';
  if (e.key === next) n = (i + 1) % props.tabs.length;
  else if (e.key === prev) n = (i - 1 + props.tabs.length) % props.tabs.length;
  else if (e.key === 'Home') n = 0;
  else if (e.key === 'End') n = props.tabs.length - 1;
  else return;
  e.preventDefault();
  emit('update:modelValue', props.tabs[n].id);
  requestAnimationFrame(() => (bar.value?.querySelectorAll<HTMLElement>('[role=tab]')[n])?.focus());
}
</script>
<template>
  <div ref="bar" class="hd-tab-bar" :class="{ 'hd-tab-bar--segments hd-btn-group-lit': variant !== 'overlay' && !tabs.some((t) => t.icon), 'hd-tab-bar--vertical': vertical, 'hd-overlay': variant === 'overlay' }" role="tablist" :aria-label="label" :aria-orientation="vertical ? 'vertical' : undefined" @keydown="onKey">
    <HdTabButton v-for="t in tabs" :key="t.id" :id="`${idPrefix}-${t.id}`" :controls="panels.has(`${idPrefix}-${t.id}-panel`) ? `${idPrefix}-${t.id}-panel` : undefined"
      :label="t.label" :icon="t.icon" :selected="t.id === modelValue" @click="emit('update:modelValue', t.id)" />
  </div>
</template>
<style>
.hd-tab-bar { display: flex; align-items: stretch; }
.hd-tab-bar--vertical { flex-direction: column; }
.hd-tab-bar--segments { display: flex; }
</style>
