<script setup lang="ts">
/**
 * The question when an app is dropped on the AI workspace: a title, a line, what can be ticked (Messages: its agents), and the
 * buttons (default slot). The host places it (`x`, `y` in what it stands in: it is moved so that it fits). Escape closes it.
 */
import { onMounted, reactive, ref } from 'vue';
import HdAvatar from '../../components/HdAvatar.vue';
import HdCheckBox from '../../components/HdCheckBox.vue';
import HdIcon from '../../components/HdIcon.vue';
import HdSquircle from '../../components/HdSquircle.vue';
/** what can be ticked; `over`: a heading above it */
export interface AiChoice { id: string; title: string; note?: string; person?: boolean; src?: string; icon?: string; color?: string; over?: string }
const props = withDefaults(defineProps<{ title: string; text?: string; choices?: AiChoice[]; x?: number; y?: number; /** takes the keyboard when it opens */ focus?: boolean }>(), { text: '', choices: () => [], x: 0, y: 0, focus: false });
const picked = defineModel<string[]>('picked', { default: () => [] });
const emit = defineEmits<{ close: [] }>();
const box = ref<HTMLElement>(), at = reactive({ x: props.x, y: props.y });
const tick = (id: string, on: boolean) => (picked.value = on ? [...picked.value.filter((p) => p !== id), id] : picked.value.filter((p) => p !== id));
onMounted(() => {
  const b = box.value!, p = b.offsetParent as HTMLElement | null;
  if (p?.clientWidth) { at.x = Math.max(12, Math.min(props.x, p.clientWidth - b.offsetWidth - 12)); at.y = Math.max(12, Math.min(props.y, p.clientHeight - b.offsetHeight - 12)); }
  if (props.focus) b.querySelector<HTMLElement>('input, button')?.focus();
});
</script>
<template>
  <div ref="box" class="x-aiq" role="dialog" :aria-label="title" :style="{ left: `${at.x}px`, top: `${at.y}px` }" @keydown.esc.stop.prevent="emit('close')">
    <h3>{{ title }}</h3><p v-if="text">{{ text }}</p>
    <div v-if="choices.length" class="x-aiq__l">
      <template v-for="c in choices" :key="c.id">
        <h4 v-if="c.over" class="x-aiq__h">{{ c.over }}</h4>
        <div class="x-aiq__a" @click="(e) => { if (!(e.target as HTMLElement).closest('.hd-check')) tick(c.id, !picked.includes(c.id)); }">
          <HdAvatar v-if="c.person" :name="c.title" :src="c.src" :size="32" />
          <HdSquircle v-else :size="32" :color="c.color" lighting="lit"><HdIcon :name="c.icon ?? 'list'" :size="16" lit /></HdSquircle>
          <span class="x-aiq__t" aria-hidden="true">{{ c.title }}<small v-if="c.note">{{ c.note }}</small></span>
          <HdCheckBox :model-value="picked.includes(c.id)" :value="c.id" :label="c.note ? `${c.title}, ${c.note}` : c.title" @update:model-value="(on) => tick(c.id, on)" />
        </div>
      </template>
    </div>
    <div class="x-aiq__b"><slot /></div>
  </div>
</template>
<style>
.x-aiq { position: absolute; z-index: 47; width: 330px; max-width: calc(100% - 24px); max-height: calc(100% - 24px); display: flex; flex-direction: column; padding: 16px; border-radius: var(--hd-radius-card); background: linear-gradient(var(--hd-surface-overlay), var(--hd-surface-overlay)), var(--hd-surface-home); color: var(--hd-c-fg); box-shadow: var(--hd-shadow-overlay), 0 0 0 1px var(--hd-c-divider); font: 400 var(--hd-font-size-small)/1.3 var(--hd-font-family-base); }
.x-aiq h3 { margin: 0 0 4px; font: var(--hd-font-weight-light) var(--hd-font-size-large)/1.1 var(--hd-font-family-light); }
.x-aiq p { margin: 0 0 12px; color: var(--hd-c-fg-secondary); }
.x-aiq__l { min-height: 0; overflow: auto; }
.x-aiq__h { margin: 10px 0 2px; font: 700 var(--hd-font-size-small)/1.2 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.x-aiq__a { cursor: pointer; display: flex; align-items: center; gap: 10px; padding: 7px 0; }
.x-aiq .hd-check__label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.x-aiq__t { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.x-aiq__a small { display: block; color: var(--hd-c-fg-secondary); font-size: var(--hd-font-size-xsmall); }
.x-aiq__b { flex: none; display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
</style>
